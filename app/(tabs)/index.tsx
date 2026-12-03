import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  Image,
  Linking,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { router } from 'expo-router';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { RootState, AppDispatch } from '@/src/store';
import { fetchDiseases } from '@/src/store/slices/diseasesSlice';
import { Disease, Report } from '@/src/types';
import { fetchApprovedReports } from '@/src/store/slices/reportsSlice';
import { fetchApprovedNews, fetchTopHeadlines } from '@/src/store/slices/newsSlice';
import { Card } from '@/src/components/Card';
import { Badge } from '@/src/components/Badge';
import { LoadingSpinner } from '@/src/components/LoadingSpinner';
import { SocialFooter } from '@/src/components/SocialFooter';
import { ChatbotFAB } from '@/src/components/ChatbotFAB';
import { COLORS, SPACING, TYPOGRAPHY, ZONES, THEMATIC_CATEGORIES } from '@/src/constants/theme';
import {
  Plus, Upload, TrendingUp, ChevronDown, ChevronUp,
  BarChart3, Users, Activity, AlertCircle, Share2
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const { profile } = useSelector((state: RootState) => state.auth);
  const { diseases, loading: diseasesLoading } = useSelector((state: RootState) => state.diseases);
  const { reports } = useSelector((state: RootState) => state.reports);
  const { articles: approvedNews, liveArticles } = useSelector((state: RootState) => state.news);

  const [refreshing, setRefreshing] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    await Promise.all([
      dispatch(fetchDiseases()),
      dispatch(fetchApprovedReports()),
      dispatch(fetchApprovedNews()),
      dispatch(fetchTopHeadlines()),
    ]);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };


  // Analytics calculations
  const totalCases = diseases.reduce((sum: number, d: Disease) => sum + d.total_cases, 0);
  const totalDeaths = diseases.reduce((sum: number, d: Disease) => sum + d.mortality, 0);
  const totalRecovered = diseases.reduce((sum: number, d: Disease) => sum + d.recovered, 0);
  const activeCases = totalCases - totalRecovered - totalDeaths;

  if (diseasesLoading && diseases.length === 0) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace('/(tabs)')}>
          <Image
            source={require('../../assets/images/WhatsApp Image 2025-11-08 at 09.39.48_7cb724fe.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>ISMPH Dashboard</Text>
        <Text style={styles.headerSubtitle}>Welcome, {profile?.full_name || profile?.email || 'User'}</Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
        }
      >
        {/* Analytics Section */}
        <Animated.View entering={FadeInDown.delay(100).duration(500)} style={styles.section}>
          <TouchableOpacity
            style={styles.sectionHeader}
            onPress={() => setShowAnalytics(!showAnalytics)}
          >
            <View style={styles.sectionTitleRow}>
              <BarChart3 size={24} color={COLORS.primary} />
              <Text style={styles.sectionTitle}>Analytics Overview</Text>
            </View>
            {showAnalytics ? <ChevronUp size={20} color={COLORS.text} /> : <ChevronDown size={20} color={COLORS.text} />}
          </TouchableOpacity>

          {showAnalytics && (
            <Animated.View entering={FadeInDown.duration(300)} style={styles.analyticsGrid}>
              <Card style={styles.analyticsCard} variant="elevated">
                <View style={[styles.analyticsIcon, { backgroundColor: COLORS.info + '20' }]}>
                  <Activity size={24} color={COLORS.info} />
                </View>
                <Text style={styles.analyticsValue}>{totalCases.toLocaleString()}</Text>
                <Text style={styles.analyticsLabel}>Total Cases</Text>
              </Card>

              <Card style={styles.analyticsCard} variant="elevated">
                <View style={[styles.analyticsIcon, { backgroundColor: COLORS.warning + '20' }]}>
                  <AlertCircle size={24} color={COLORS.warning} />
                </View>
                <Text style={styles.analyticsValue}>{activeCases.toLocaleString()}</Text>
                <Text style={styles.analyticsLabel}>Active Cases</Text>
              </Card>

              <Card style={styles.analyticsCard} variant="elevated">
                <View style={[styles.analyticsIcon, { backgroundColor: COLORS.success + '20' }]}>
                  <Users size={24} color={COLORS.success} />
                </View>
                <Text style={styles.analyticsValue}>{totalRecovered.toLocaleString()}</Text>
                <Text style={styles.analyticsLabel}>Recovered</Text>
              </Card>

              <Card style={styles.analyticsCard} variant="elevated">
                <View style={[styles.analyticsIcon, { backgroundColor: COLORS.error + '20' }]}>
                  <AlertCircle size={24} color={COLORS.error} />
                </View>
                <Text style={styles.analyticsValue}>{totalDeaths.toLocaleString()}</Text>
                <Text style={styles.analyticsLabel}>Deaths</Text>
              </Card>
            </Animated.View>
          )}
        </Animated.View>

        {/* Quick Actions */}
        <Animated.View entering={FadeInRight.delay(200).duration(500)} style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.carousel}>
            <Card style={styles.actionCard} variant="elevated" onPress={() => router.push('/reports')}>
              <Plus size={32} color={COLORS.primary} />
              <Text style={styles.actionTitle}>Create Report</Text>
              <Text style={styles.actionSubtitle}>Submit new PHC report</Text>
            </Card>

            <Card style={styles.actionCard} variant="elevated" onPress={() => router.push('/reports')}>
              <Upload size={32} color={COLORS.secondary} />
              <Text style={styles.actionTitle}>Upload Media</Text>
              <Text style={styles.actionSubtitle}>Add photos or videos</Text>
            </Card>

            <Card style={styles.actionCard} variant="elevated" onPress={() => router.push('/news')}>
              <TrendingUp size={32} color={COLORS.info} />
              <Text style={styles.actionTitle}>Trending News</Text>
              <Text style={styles.actionSubtitle}>Latest health updates</Text>
            </Card>
          </ScrollView>
        </Animated.View>


        {/* Thematic Area of Focus */}
        <Animated.View entering={FadeInDown.delay(300).duration(500)} style={styles.section}>
          <Text style={styles.sectionTitle}>Thematic Area of Focus</Text>
          <Text style={styles.sectionSubtitle}>Explore health topics and policies</Text>
          <View style={styles.categoriesGrid}>
            {THEMATIC_CATEGORIES.map((category, index) => {
              const IconComponent = category.icon;
              return (
                <Animated.View
                  key={category.id}
                  entering={FadeInDown.delay(300 + index * 50).duration(500)}
                  style={{ width: '48%' }} // Helper wrapper for grid layout
                >
                  <TouchableOpacity
                    onPress={() => {
                      // Navigate to news page with category filter
                      router.push({
                        pathname: '/news',
                        params: { category: category.name }
                      });
                    }}
                  >
                    <Card style={styles.categoryCard} variant="outlined">
                      <View style={[styles.categoryIcon, { backgroundColor: category.color + '20' }]}>
                        <IconComponent size={24} color={category.color} />
                      </View>
                      <Text style={styles.categoryName}>{category.name}</Text>
                      <Text style={styles.categoryDescription} numberOfLines={2}>
                        {category.description}
                      </Text>
                      <View style={styles.categoryNewsCount}>
                        <Text style={styles.categoryNewsCountText}>
                          {[...approvedNews, ...liveArticles].filter(article => article.category === category.name).length} articles
                        </Text>
                      </View>
                    </Card>
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>
        </Animated.View>

        {/* Policy Commitments */}
        <Animated.View entering={FadeInDown.delay(400).duration(500)} style={styles.section}>
          <Text style={styles.sectionTitle}>Policy Commitments</Text>
          <Card
            style={styles.policyCard}
            variant="outlined"
            onPress={() => router.push({ pathname: '/news', params: { category: 'Health Policy/Legislation' } })}
          >
            <Badge label="Active" variant="custom" style={{ backgroundColor: COLORS.success }} />
            <Text style={styles.policyTitle}>Government Support</Text>
            <Text style={styles.policyText}>
              Full backing from Ministry of Health for ISMPH initiatives
            </Text>
          </Card>

          <Card
            style={styles.policyCard}
            variant="outlined"
            onPress={() => router.push({ pathname: '/news', params: { category: 'Health Budget/Finance' } })}
          >
            <Badge label="Funded" variant="custom" style={{ backgroundColor: COLORS.error }} />
            <Text style={styles.policyTitle}>Resource Allocation</Text>
            <Text style={styles.policyText}>Dedicated funding for health monitoring systems</Text>
          </Card>

          <Card
            style={styles.policyCard}
            variant="outlined"
            onPress={() => router.push({ pathname: '/news', params: { category: 'Health Policy/Legislation' } })}
          >
            <Badge label="Enacted" variant="custom" style={{ backgroundColor: COLORS.warning }} />
            <Text style={styles.policyTitle}>Policy Framework</Text>
            <Text style={styles.policyText}>New policies to strengthen disease surveillance</Text>
          </Card>
        </Animated.View>

        {/* Recent Reports */}
        {reports.length > 0 && (
          <Animated.View entering={FadeInDown.delay(500).duration(500)} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Reports</Text>
              <TouchableOpacity onPress={() => router.push('/reports')}>
                <Text style={styles.viewAll}>View All</Text>
              </TouchableOpacity>
            </View>
            {reports.slice(0, 3).map((report: Report) => (
              <Card key={report.id} style={styles.reportCard} variant="elevated">
                <View style={styles.reportHeader}>
                  <Text style={styles.reportTitle}>{report.title}</Text>
                  <View style={styles.reportHeaderRight}>
                    <Badge label={report.priority} type="priority" variant={report.priority} />
                    <TouchableOpacity
                      onPress={() => {
                        const message = `${report.title}\n\n${report.description}\n\nShared from ISMPH`;
                        Linking.openURL(`whatsapp://send?text=${encodeURIComponent(message)}`).catch(() => {
                          Linking.openURL(`mailto:?subject=${encodeURIComponent(report.title)}&body=${encodeURIComponent(report.description)}`);
                        });
                      }}
                      style={styles.shareButton}
                    >
                      <Share2 size={16} color={COLORS.textSecondary} />
                    </TouchableOpacity>
                  </View>
                </View>
                <Text style={styles.reportMeta}>
                  {report.state} • {new Date(report.created_at).toLocaleDateString()}
                </Text>
                <Text style={styles.reportDescription} numberOfLines={2}>
                  {report.description}
                </Text>
              </Card>
            ))}
          </Animated.View>
        )}

        <SocialFooter />
      </ScrollView>

      <ChatbotFAB />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { backgroundColor: COLORS.primary, padding: SPACING.md, paddingTop: SPACING.sm, alignItems: 'center' },
  logo: { width: 80, height: 80, marginBottom: SPACING.sm },
  headerTitle: { ...TYPOGRAPHY.h2, color: COLORS.white },
  headerSubtitle: { ...TYPOGRAPHY.body2, color: COLORS.white, opacity: 0.9, marginTop: SPACING.xs },
  content: { flex: 1 },
  section: { padding: SPACING.md },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  sectionTitle: { ...TYPOGRAPHY.h3, color: COLORS.text, marginBottom: SPACING.md },
  sectionSubtitle: { ...TYPOGRAPHY.body2, color: COLORS.textSecondary, marginBottom: SPACING.md, marginTop: -SPACING.sm },
  viewAll: { ...TYPOGRAPHY.body2, color: COLORS.primary, fontWeight: '600' },

  // Analytics
  analyticsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  analyticsCard: { flex: 1, minWidth: (width - SPACING.md * 3) / 2, alignItems: 'center' }, // Removed padding
  analyticsIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm },
  analyticsValue: { ...TYPOGRAPHY.h2, color: COLORS.text, marginTop: SPACING.xs },
  analyticsLabel: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary, marginTop: SPACING.xs, textAlign: 'center' },

  // Quick Actions
  carousel: { marginHorizontal: -SPACING.md, paddingHorizontal: SPACING.md },
  actionCard: { width: 140, marginRight: SPACING.md, alignItems: 'center' }, // Removed padding
  actionTitle: { ...TYPOGRAPHY.body1, fontWeight: '600', marginTop: SPACING.sm, textAlign: 'center' },
  actionSubtitle: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary, textAlign: 'center', marginTop: SPACING.xs },

  // Disease Tracker
  zoneCard: { marginBottom: SPACING.md },
  zoneHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  zoneHeaderLeft: { flex: 1 },
  zoneTitle: { ...TYPOGRAPHY.h4, color: COLORS.text },
  zoneSubtitle: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary, marginTop: SPACING.xs },
  diseaseList: { marginTop: SPACING.md },
  diseaseCard: { backgroundColor: COLORS.surface, borderRadius: 8, padding: SPACING.md, marginBottom: SPACING.sm },
  diseaseHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.xs },
  diseaseName: { ...TYPOGRAPHY.body1, fontWeight: '600', color: COLORS.text },
  diseaseState: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary, marginBottom: SPACING.sm },
  severityIndicator: { width: 12, height: 12, borderRadius: 6 },
  diseaseStats: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.md },
  statItem: { alignItems: 'center' },
  statLabel: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary, marginBottom: SPACING.xs },
  statValue: { ...TYPOGRAPHY.body1, fontWeight: '600', color: COLORS.text },
  rateSection: { marginBottom: SPACING.sm },
  rateLabel: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary, marginBottom: SPACING.xs },
  progressBar: { height: 6, backgroundColor: COLORS.border, borderRadius: 3, overflow: 'hidden' },

  // Categories
  categoriesGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: SPACING.md }, // Improved grid layout
  categoryCard: { width: '100%' }, // Removed fixed width and padding, let helper wrapper handle width
  categoryIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm },
  categoryName: { ...TYPOGRAPHY.body2, fontWeight: '600', marginBottom: SPACING.xs },
  categoryDescription: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary },
  categoryNewsCount: { marginTop: SPACING.xs },
  categoryNewsCountText: { ...TYPOGRAPHY.caption, color: COLORS.primary, fontWeight: '600' },

  // Policy
  policyCard: { marginBottom: SPACING.md },
  policyTitle: { ...TYPOGRAPHY.body1, fontWeight: '600', marginTop: SPACING.sm, marginBottom: SPACING.xs },
  policyText: { ...TYPOGRAPHY.body2, color: COLORS.textSecondary },

  // Reports
  reportCard: { marginBottom: SPACING.md },
  reportHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.xs },
  reportHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  reportTitle: { ...TYPOGRAPHY.body1, fontWeight: '600', flex: 1, marginRight: SPACING.sm },
  reportMeta: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary, marginBottom: SPACING.xs },
  reportDescription: { ...TYPOGRAPHY.body2, color: COLORS.text },
  shareButton: { padding: SPACING.xs },
});
