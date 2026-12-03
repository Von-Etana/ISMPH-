import { Redirect } from 'expo-router';
export default function ReportList() {
  return <Redirect href={{pathname:'/(tabs)/reports', params:{filter:'approved'}}} />;
}
