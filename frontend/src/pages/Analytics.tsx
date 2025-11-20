import { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  getPerformanceTrends,
  getChurnRiskDistribution,
  getRetentionMetrics,
  getOverviewAnalytics,
} from '../services/api';
import { format } from 'date-fns';

export default function Analytics() {
  const [performanceData, setPerformanceData] = useState<any[]>([]);
  const [churnData, setChurnData] = useState<any>(null);
  const [retentionData, setRetentionData] = useState<any>(null);
  const [overviewData, setOverviewData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState(30);

  useEffect(() => {
    Promise.all([
      getPerformanceTrends(timeRange),
      getChurnRiskDistribution(),
      getRetentionMetrics(),
      getOverviewAnalytics(),
    ])
      .then(([perfRes, churnRes, retRes, overviewRes]) => {
        setPerformanceData(
          perfRes.data.map((d: any) => ({
            ...d,
            date: format(new Date(d.date), 'MMM d'),
          }))
        );
        setChurnData(churnRes.data);
        setRetentionData(retRes.data);
        setOverviewData(overviewRes.data);
      })
      .catch(err => console.error('Error loading analytics:', err))
      .finally(() => setLoading(false));
  }, [timeRange]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading analytics...</div>
      </div>
    );
  }

  const churnChartData = churnData
    ? [
        { name: 'Low Risk', value: churnData.low, color: '#22c55e' },
        { name: 'Medium Risk', value: churnData.medium, color: '#f59e0b' },
        { name: 'High Risk', value: churnData.high, color: '#f97316' },
        { name: 'Critical Risk', value: churnData.critical, color: '#ef4444' },
      ]
    : [];

  const sessionStatusData = overviewData?.sessions_by_status
    ? Object.entries(overviewData.sessions_by_status).map(([status, count]) => ({
        status: status.charAt(0).toUpperCase() + status.slice(1),
        count,
      }))
    : [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
          <p className="mt-2 text-gray-600">
            Comprehensive insights into tutor performance and retention
          </p>
        </div>
        <div>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(parseInt(e.target.value))}
            className="mt-1 block pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-primary-500 focus:border-primary-500 rounded-md"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={60}>Last 60 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>
      </div>

      {/* Performance Trend */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          Performance Score Trend
        </h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={performanceData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis domain={[0, 5]} />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="avg_score"
              stroke="#0ea5e9"
              strokeWidth={2}
              name="Average Score"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Churn Risk Distribution */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Churn Risk Distribution
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={churnChartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {churnChartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Session Status Distribution */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Session Status (Last 7 Days)
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={sessionStatusData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="status" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="count" fill="#0ea5e9" name="Sessions" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Retention Metrics */}
      {retentionData && (
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">
            Retention Enhancement Metrics
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="border-l-4 border-red-500 pl-4">
              <div className="text-sm font-medium text-gray-500 mb-1">
                Poor First Sessions (30d)
              </div>
              <div className="text-3xl font-bold text-gray-900">
                {retentionData.poor_first_sessions_30d}
              </div>
              <div className="mt-2 text-xs text-gray-600">
                24% of churners fail at first session
              </div>
              <div className="mt-2 text-xs text-red-600 font-medium">
                🎯 Target: &lt; 5 per month
              </div>
            </div>

            <div className="border-l-4 border-orange-500 pl-4">
              <div className="text-sm font-medium text-gray-500 mb-1">
                High Reschedule Rate
              </div>
              <div className="text-3xl font-bold text-gray-900">
                {retentionData.tutors_high_reschedule_rate}
              </div>
              <div className="mt-2 text-xs text-gray-600">
                98.2% of reschedules are tutor-initiated
              </div>
              <div className="mt-2 text-xs text-orange-600 font-medium">
                🎯 Threshold: &gt;30% reschedule rate
              </div>
            </div>

            <div className="border-l-4 border-red-500 pl-4">
              <div className="text-sm font-medium text-gray-500 mb-1">
                No-Show Risk Tutors
              </div>
              <div className="text-3xl font-bold text-gray-900">
                {retentionData.tutors_at_no_show_risk}
              </div>
              <div className="mt-2 text-xs text-gray-600">
                16% of replacements due to no-shows
              </div>
              <div className="mt-2 text-xs text-red-600 font-medium">
                🎯 Threshold: ≥2 no-shows
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Key Insights */}
      <div className="bg-gradient-to-r from-primary-50 to-blue-50 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Key Insights</h2>
        <div className="space-y-3">
          <div className="flex items-start">
            <div className="flex-shrink-0 h-5 w-5 text-primary-600 mt-0.5">📊</div>
            <p className="ml-3 text-sm text-gray-700">
              <strong>Performance Tracking:</strong> System analyzes {overviewData?.sessions_today || 0} sessions
              daily with AI-powered evaluation within 1 hour of completion
            </p>
          </div>
          <div className="flex items-start">
            <div className="flex-shrink-0 h-5 w-5 text-orange-600 mt-0.5">⚠️</div>
            <p className="ml-3 text-sm text-gray-700">
              <strong>Churn Prevention:</strong> Early detection of at-risk tutors enables
              proactive coaching interventions before issues escalate
            </p>
          </div>
          <div className="flex items-start">
            <div className="flex-shrink-0 h-5 w-5 text-green-600 mt-0.5">✓</div>
            <p className="ml-3 text-sm text-gray-700">
              <strong>First Session Focus:</strong> Special attention to first sessions where
              24% of tutor churn originates, with immediate feedback loops
            </p>
          </div>
          <div className="flex items-start">
            <div className="flex-shrink-0 h-5 w-5 text-purple-600 mt-0.5">🤖</div>
            <p className="ml-3 text-sm text-gray-700">
              <strong>AI-Driven Insights:</strong> Sophisticated pattern recognition identifies
              coaching opportunities that human reviewers might miss
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
