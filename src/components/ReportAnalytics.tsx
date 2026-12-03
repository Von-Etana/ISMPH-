import React, { useCallback, useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { supabase } from '../services/supabase';
import { COLORS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { Card } from './Card';

interface Summary {
  region: string;
  category: string;
  status: string;
  month: string;
  reports: number;
}

const groups = [['status','Status'],['region','State'],['category','Category'],['month','Month']] as const;

export default function ReportAnalytics() {
  const [days,setDays] = useState(30);
  const [rows,setRows] = useState<Summary[]>([]);
  const [message,setMessage] = useState('Loading reports…');
  useFocusEffect(useCallback(() => {
    let active = true;
    const channel = supabase
      .channel('report-analytics-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => {
        supabase.rpc('report_breakdown', { days }).then(({ data, error }) => {
          if (!active) return;
          setRows(data || []);
          setMessage(error?.message || (data?.length ? '' : 'No reports in this period.'));
        });
      })
      .subscribe();
    setRows([]);
    setMessage('Loading reports…');
    supabase.rpc('report_breakdown',{days}).then(({data,error}) => {
      if (!active) return;
      setRows(data || []);
      setMessage(error?.message || (data?.length ? '' : 'No reports in this period.'));
    });
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [days]));
  return <ScrollView contentContainerStyle={styles.page}>
    <Text style={styles.title}>Report analytics</Text>
    <View style={styles.periods}>{[7,30,90,365].map(period => <TouchableOpacity accessibilityRole="button"
      key={period} onPress={() => setDays(period)} accessibilityState={{selected:days===period}}>
      <Text style={{color:days===period ? COLORS.primary : COLORS.textSecondary}}>{period} days</Text>
    </TouchableOpacity>)}</View>
    {message ? <Text>{message}</Text> : <>
      <Text style={styles.title}>{rows.reduce((sum,row)=>sum+Number(row.reports),0)} reports</Text>
      {groups.map(([key,title]) => {
        const counts = new Map<string,number>();
        for (const row of rows) {
          const label = key === 'month' ? row.month.slice(0,7) : row[key];
          counts.set(label,(counts.get(label) || 0) + Number(row.reports));
        }
        return <Card key={key}><Text style={styles.heading}>{title}</Text>
          {Array.from(counts).map(([label,count]) => <View key={label} style={styles.line}>
            <Text>{label}</Text><Text>{count}</Text>
          </View>)}</Card>;
      })}
    </>}
  </ScrollView>;
}

const styles = StyleSheet.create({
  page:{padding:SPACING.lg,gap:SPACING.md,backgroundColor:COLORS.background},
  title:{...TYPOGRAPHY.h2,color:COLORS.text},
  heading:{...TYPOGRAPHY.h3,color:COLORS.text},
  periods:{flexDirection:'row',justifyContent:'space-between',paddingVertical:SPACING.md},
  line:{flexDirection:'row',justifyContent:'space-between',paddingVertical:SPACING.xs},
});
