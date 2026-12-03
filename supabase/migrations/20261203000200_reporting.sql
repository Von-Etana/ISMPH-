alter table public.reports add column submission_key text;
create unique index reports_submission_key on public.reports(user_id,submission_key);

-- Use the authenticated identity for authorization, including inside RLS policies.
create function public.can_review(region text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select from public.profiles where id = auth.uid() and
    (role = 'super_admin' or (role = 'state_admin' and state = region)));
$$;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check(role in ('public','pending_staff','staff','state_admin','super_admin'));

drop trigger if exists on_auth_user_created_auto_confirm on auth.users;
create function public.provision_profile() returns trigger language plpgsql
security definer set search_path = '' as $$
begin
  insert into public.profiles(id,email,full_name,state,role)
  values(new.id,new.email,new.raw_user_meta_data->>'full_name',nullif(new.raw_user_meta_data->>'state',''),
    case when new.raw_user_meta_data->>'account_type'='pending_staff' then 'pending_staff' else 'public' end);
  return new;
end $$;
create trigger provision_profile after insert on auth.users for each row execute function public.provision_profile();
insert into public.profiles(id,email,full_name,role)
select id,email,raw_user_meta_data->>'full_name','public' from auth.users on conflict(id) do nothing;

-- Replace historical permissive policies across all supported setup scripts.
do $$ declare pol record; begin
  for pol in select * from pg_policies where schemaname='public' and tablename in ('profiles','reports','notifications')
  loop execute format('drop policy %I on public.%I',pol.policyname,pol.tablename); end loop;
end $$;
revoke insert, update, delete, truncate on public.profiles from public, anon, authenticated;
grant update(full_name,phone,avatar_url,language_preference,notification_enabled) on public.profiles to authenticated;
create policy profile_read on public.profiles for select to authenticated using(id=auth.uid() or public.can_review(state));
create policy profile_edit on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());

create function public.change_profile_role(target uuid, desired text) returns setof public.profiles
language plpgsql security definer set search_path = '' as $$
begin
  return query update public.profiles p set role=desired where p.id=target and target<>auth.uid()
    and (public.can_review(null) or (public.can_review(p.state) and p.role in ('public','pending_staff','staff')
    and desired in ('public','staff'))) returning p.*;
  if not found then raise exception 'Role change unavailable'; end if;
end $$;
revoke all on function public.change_profile_role(uuid,text) from public;
grant execute on function public.change_profile_role(uuid,text) to authenticated;

create policy report_read on public.reports for select to authenticated using(user_id=auth.uid() or public.can_review(state));
create function public.owns_attachment_paths(paths jsonb) returns boolean language sql stable set search_path='' as $$
  select not exists(select from jsonb_array_elements_text(paths) as f(path)
    where path is null or split_part(path,'/',1) <> auth.uid()::text);
$$;
create policy report_insert on public.reports for insert to authenticated with check(user_id=auth.uid() and status='pending' and jsonb_typeof(media_urls)='array' and public.owns_attachment_paths(media_urls));
revoke update on public.reports from public, anon, authenticated;
grant update(status,updated_at) on public.reports to authenticated;
create policy report_decision on public.reports for update to authenticated using(public.can_review(state))
  with check(public.can_review(state) and status in ('approved','rejected'));

drop policy if exists "Admins can view all feedback" on public.feedback;
drop policy if exists "Admins can update feedback status" on public.feedback;
create policy review_feedback on public.feedback for select to authenticated using(public.can_review(state));
create policy decide_feedback on public.feedback for update to authenticated using(public.can_review(state)) with check(public.can_review(state));

create policy notification_read on public.notifications for select to authenticated using(user_id=auth.uid());
create policy notification_seen on public.notifications for update to authenticated using(user_id=auth.uid());
revoke update on public.notifications from public,anon,authenticated;
grant update(is_read) on public.notifications to authenticated;
create function public.report_notification() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    insert into public.notifications(user_id,title,message,related_entity_type,related_entity_id)
    select id,'Report awaiting review', new.title,'report',new.id from public.profiles
    where role='super_admin' or (role='state_admin' and state=new.state);
  elsif old.status is distinct from new.status then
    insert into public.notifications(user_id,title,message,related_entity_type,related_entity_id)
    values(new.user_id,'Report ' || new.status,new.title,'report',new.id);
  end if;
  return new;
end $$;
create trigger report_notification after insert or update of status on public.reports for each row execute function public.report_notification();

-- Private tokens are separate from readable profiles.
create table public.push_devices(token text primary key,user_id uuid not null references auth.users on delete cascade);
alter table public.push_devices enable row level security;
create function public.register_push_token(device_token text) returns void language sql security definer set search_path='' as $$
  insert into public.push_devices values(device_token,auth.uid()) on conflict(token) do update set user_id=excluded.user_id;
$$;
revoke all on function public.register_push_token(text) from public;
grant execute on function public.register_push_token(text) to authenticated;

create extension if not exists pg_net with schema extensions;
create table public.notification_dispatch(notification_id uuid references public.notifications on delete cascade,request_id bigint, error text);
alter table public.notification_dispatch enable row level security;
create function public.dispatch_notification() returns trigger language plpgsql security definer set search_path='' as $$
declare device record; request bigint;
begin
  for device in select token from public.push_devices d join public.profiles p on p.id=d.user_id
    where d.user_id=new.user_id and p.notification_enabled loop
    begin
      select net.http_post(url:='https://exp.host/--/api/v2/push/send',
        body:=jsonb_build_object('to',device.token,'title',new.title,'body','Open ISMPH for details.')) into request;
      insert into public.notification_dispatch values(new.id,request,null);
    exception when others then insert into public.notification_dispatch values(new.id,null,sqlerrm);
    end;
  end loop;
  return new;
end $$;
create trigger dispatch_notification after insert on public.notifications for each row execute function public.dispatch_notification();

insert into storage.buckets(id,name,public) values('report-attachments','report-attachments',false) on conflict(id) do nothing;
insert into storage.buckets(id,name,public) values('avatars','avatars',true) on conflict(id) do update set public=true;
create policy upload_attachment on storage.objects for insert to authenticated with check
  (bucket_id='report-attachments' and (storage.foldername(name))[1]=auth.uid()::text);
create policy read_attachment on storage.objects for select to authenticated using
  (bucket_id='report-attachments' and ((storage.foldername(name))[1]=auth.uid()::text or exists
  (select from public.reports r where r.media_urls ? name and public.can_review(r.state))));
create policy remove_attachment on storage.objects for delete to authenticated using
  (bucket_id='report-attachments' and (storage.foldername(name))[1]=auth.uid()::text);
create policy avatar_upload on storage.objects for insert to authenticated with check
  (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy avatar_read on storage.objects for select using (bucket_id='avatars');
create policy avatar_update on storage.objects for update to authenticated using
  (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy avatar_remove on storage.objects for delete to authenticated using
  (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);

alter table public.feedback add column if not exists tags text[] default '{}',
  add column if not exists admin_message text, add column if not exists action_taken text,
  add column if not exists is_read boolean default false;
revoke insert on public.feedback from public,anon,authenticated;
grant insert(user_id,facility_name,category,description,priority,state,tags,status,created_at,updated_at) on public.feedback to authenticated;
drop policy if exists "Users can create feedback" on public.feedback;
create policy submit_feedback on public.feedback for insert to authenticated with check(user_id=auth.uid() and status='pending');

create function public.report_breakdown(days integer)
returns table(region text, category text, status text, month date, reports bigint)
language sql stable security invoker set search_path='' as $$
  select r.state,r.category,r.status,date_trunc('month',r.created_at)::date,count(*)
  from public.reports r where r.created_at >= now() - make_interval(days=>days)
  group by 1,2,3,4 order by 4,1,2,3;
$$;

revoke all on public.push_devices, public.notification_dispatch from public, anon, authenticated;
revoke truncate, references, trigger on public.reports, public.feedback, public.notifications from public, anon, authenticated;
