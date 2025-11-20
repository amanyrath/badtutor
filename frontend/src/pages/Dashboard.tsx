import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Calendar, AlertCircle, TrendingUp } from 'lucide-react';
import { getOverviewAnalytics, getRetentionMetrics } from '../services/api';
import { OverviewAnalytics, RetentionMetrics } from '../types';

export default function Dashboard() {
  const [analytics, setAnalytics] = useState<OverviewAnalytics | null>(null);
  const [retention, setRetention] = useState<RetentionMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getOverviewAnalytics(),
      getRetentionMetrics()
    ])
      .then(([analyticsRes, retentionRes]) => {
        setAnalytics(analyticsRes.data);
        setRetention(retentionRes.data);
      })
      .catch(err => console.error('Error loading dashboard:', err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading dashboard...</div>
      </div>
    );
  }

  if (!analytics || !retention) {
    return (
      <div className="text-center text-gray-600">
        Failed to load dashboard data
      </div>
    );
  }

  const stats = [
    {
      name: 'Active Tutors',
      value: analytics.total_tutors,
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      name: 'Sessions Today',
      value: analytics.sessions_today,
      icon: Calendar,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      name: 'Coaching Alerts',
      value: analytics.active_coaching_opportunities.total,
      icon: AlertCircle,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      link: '/coaching',
      badge: analytics.active_coaching_opportunities.critical > 0
        ? `${analytics.active_coaching_opportunities.critical} critical`
        : undefined,
    },
    {
      name: 'Avg Performance',
      value: analytics.average_performance_score.toFixed(2),
      suffix: '/5.0',
      icon: TrendingUp,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
  ];

  const retentionIssues = [
    {
      label: 'Poor First Sessions (30d)',
      value: retention.poor_first_sessions_30d,
      description: '24% of churners fail here',
      severity: 'critical' as const,
    },
    {
      label: 'High Reschedule Rate',
      value: retention.tutors_high_reschedule_rate,
      description: '98.2% of reschedules are tutor-initiated',
      severity: 'high' as const,
    },
    {
      label: 'No-Show Risk',
      value: retention.tutors_at_no_show_risk,
      description: '16% of replacements due to no-shows',
      severity: 'high' as const,
    },
  ];

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'border-red-500 bg-red-50';
      case 'high':
        return 'border-orange-500 bg-orange-50';
      case 'medium':
        return 'border-yellow-500 bg-yellow-50';
      default:
        return 'border-blue-500 bg-blue-50';
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-2 text-gray-600">
          Overview of tutor performance and coaching opportunities
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const content = (
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className={`flex-shrink-0 ${stat.bgColor} rounded-md p-3`}>
                    <Icon className={`h-6 w-6 ${stat.color}`} />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        {stat.name}
                      </dt>
                      <dd className="flex items-baseline">
                        <div className="text-2xl font-semibold text-gray-900">
                          {stat.value}
                          {stat.suffix && (
                            <span className="text-sm text-gray-500 ml-1">
                              {stat.suffix}
                            </span>
                          )}
                        </div>
                        {stat.badge && (
                          <span className="ml-2 text-xs font-medium text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                            {stat.badge}
                          </span>
                        )}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          );

          return stat.link ? (
            <Link key={stat.name} to={stat.link} className="hover:opacity-90 transition">
              {content}
            </Link>
          ) : (
            <div key={stat.name}>{content}</div>
          );
        })}
      </div>

      {/* Retention Enhancement Section */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Retention Enhancement Metrics
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Key indicators for tutor retention and performance
            </p>
          </div>
          <Link
            to="/tutors"
            className="text-sm font-medium text-primary-600 hover:text-primary-500"
          >
            View all tutors →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {retentionIssues.map((issue) => (
            <div
              key={issue.label}
              className={`border-l-4 p-4 rounded ${getSeverityColor(issue.severity)}`}
            >
              <div className="text-2xl font-bold text-gray-900">{issue.value}</div>
              <div className="text-sm font-medium text-gray-700 mt-1">
                {issue.label}
              </div>
              <div className="text-xs text-gray-600 mt-1">{issue.description}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Session Status Distribution */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          Recent Session Status (7 days)
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {Object.entries(analytics.sessions_by_status).map(([status, count]) => (
            <div key={status} className="text-center">
              <div className="text-2xl font-bold text-gray-900">{count}</div>
              <div className="text-sm text-gray-600 capitalize">{status}</div>
            </div>
          ))}
        </div>
      </div>

      {/* First Session Success Rate */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          First Session Success Rate (30 days)
        </h2>
        <div className="flex items-center">
          <div className="flex-1">
            <div className="text-4xl font-bold text-gray-900">
              {analytics.first_session_success_rate.toFixed(1)}%
            </div>
            <p className="mt-2 text-sm text-gray-600">
              Critical metric: 24% of churners fail at first session
            </p>
          </div>
          <div className="flex-shrink-0">
            <div className="relative w-32 h-32">
              <svg className="transform -rotate-90 w-32 h-32">
                <circle
                  cx="64"
                  cy="64"
                  r="56"
                  stroke="currentColor"
                  strokeWidth="12"
                  fill="none"
                  className="text-gray-200"
                />
                <circle
                  cx="64"
                  cy="64"
                  r="56"
                  stroke="currentColor"
                  strokeWidth="12"
                  fill="none"
                  strokeDasharray={`${2 * Math.PI * 56}`}
                  strokeDashoffset={`${
                    2 * Math.PI * 56 * (1 - analytics.first_session_success_rate / 100)
                  }`}
                  className={
                    analytics.first_session_success_rate >= 70
                      ? 'text-green-500'
                      : analytics.first_session_success_rate >= 50
                      ? 'text-yellow-500'
                      : 'text-red-500'
                  }
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* High Risk Tutors Alert */}
      {analytics.high_risk_tutors > 0 && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
          <div className="flex">
            <div className="flex-shrink-0">
              <AlertCircle className="h-5 w-5 text-red-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                {analytics.high_risk_tutors} High-Risk Tutors Detected
              </h3>
              <div className="mt-2 text-sm text-red-700">
                <p>
                  These tutors show patterns indicating high churn risk. Immediate coaching
                  intervention recommended.
                </p>
              </div>
              <div className="mt-4">
                <Link
                  to="/tutors"
                  className="text-sm font-medium text-red-800 hover:text-red-700"
                >
                  Review at-risk tutors →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
