import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { supabase } from './supabase';
import { Feedback } from '../types';

interface FeedbackRow extends Feedback {
  tags: string[];
  is_read: boolean;
  action_taken: string | null;
  admin_message: string | null;
}

function toRecord(row: FeedbackRow) {
  return {...row, facility:row.facility_name, issue:row.category, tags:row.tags || [],
    submittedAt:row.created_at, isRead:row.is_read, actionTaken:row.action_taken, adminMessage:row.admin_message};
}

export function useFeedbackRecords(owner?: string) {
  const [records, setRecords] = useState<ReturnType<typeof toRecord>[]>([]);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useFocusEffect(useCallback(() => {
    let active = true;
    setError('');
    setRecords([]);
    let query = supabase.from('feedback').select('*').order('created_at', {ascending:false});
    if (owner === '') return;
    if (owner) query = query.eq('user_id',owner);
    query.then(result => {
      if (!active) return;
      if (result.error) setError(result.error.message);
      else setRecords((result.data as FeedbackRow[]).map(toRecord));
    });
    return () => {active = false;};
  }, [owner, revision]));
  return {records, error, refresh: () => setRevision(value => value + 1)};
}
