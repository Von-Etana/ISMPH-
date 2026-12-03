-- Run in a disposable database after the migrations.
begin;
insert into auth.users(id,email,raw_user_meta_data) values
('00000000-0000-4000-8000-000000000001','reporter@example.test','{}'),
('00000000-0000-4000-8000-000000000002','reviewer@example.test','{}'),
('00000000-0000-4000-8000-000000000003','other@example.test','{}');
update public.profiles set role='state_admin',state='Lagos' where email='reviewer@example.test';
update public.profiles set role='state_admin',state='Kano' where email='other@example.test';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$ begin
  begin update public.profiles set role='super_admin' where id=auth.uid();
    raise exception 'Role edit unexpectedly allowed'; exception when insufficient_privilege then null; end;
end $$;
insert into public.reports(id,user_id,title,category,description,state)
values('10000000-0000-4000-8000-000000000001',auth.uid(),'Clinic report','Equipment','Photo submitted','Lagos');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $$ begin
  if exists(select from public.reports where title='Clinic report') then raise exception 'Out-of-state report visible'; end if;
  update public.reports set status='rejected' where title='Clinic report';
  if found then raise exception 'Out-of-state decision allowed'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$ begin
  if not exists(select from public.notifications where title='Report awaiting review') then raise exception 'Missing reviewer notification'; end if;
  update public.reports set status='approved' where title='Clinic report';
  if not found then raise exception 'Reviewer unable to approve'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$ begin
  if not exists(select from public.reports where title='Clinic report' and status='approved') then raise exception 'Decision missing'; end if;
  if not exists(select from public.notifications where title='Report approved') then raise exception 'Reporter notification missing'; end if;
end $$;
insert into public.feedback(user_id,facility_name,category,description,state,tags)
values(auth.uid(),'Test clinic','Equipment','Missing equipment','Lagos',array['Urgent']);
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
update public.feedback set admin_message='Under review',is_read=true where facility_name='Test clinic';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$ begin
  if not exists(select from public.feedback where facility_name='Test clinic' and admin_message='Under review') then
    raise exception 'Feedback response missing'; end if;
  if not exists(select from public.report_breakdown(7) where region='Lagos' and status='approved') then
    raise exception 'Reporting analytics missing'; end if;
end $$;
rollback;
