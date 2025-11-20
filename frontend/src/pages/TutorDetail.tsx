import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, AlertCircle, TrendingUp, Calendar, Star } from 'lucide-react';
import { getTutorDashboard } from '../services/api';
import { format } from 'date-fns';

interface TutorDashboard {
  tutor: any;
  recent_sessions: any[];
  coaching_opportunities: any[];
  churn_prediction: any;
}

export default function TutorDetail() {
  const { id } = useParams<{ id: string }>();
  const [dashboard, setDashboard] = useState<TutorDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      getTutorDashboard(parseInt(id))
        .then(res => setDashboard(res.data))
        .catch(err => console.error('Error loading tutor dashboard:', err))
        .finally(() => setLoading(false));
    }
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading tutor details...</div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="text-center text-gray-600">
        Failed to load tutor details
      </div>
    );
  }

  const { tutor, recent_sessions, coaching_opportunities, churn_prediction } = dashboard;

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'critical':
        return 'text-red-600 bg-red-100';
      case 'high':
        return 'text-orange-600 bg-orange-100';
      case 'medium':
        return 'text-yellow-600 bg-yellow-100';
      default:
        return 'text-green-600 bg-green-100';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          to="/tutors"
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to tutors
        </Link>
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{tutor.name}</h1>
            <p className="mt-1 text-gray-600">{tutor.email}</p>
          </div>
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
              tutor.status === 'active'
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-800'
            }`}
          >
            {tutor.status}
          </span>
        </div>
      </div>

      {/* Churn Risk Alert */}
      {churn_prediction && churn_prediction.risk_level !== 'low' && (
        <div
          className={`border-l-4 p-4 rounded ${
            churn_prediction.risk_level === 'critical'
              ? 'bg-red-50 border-red-500'
              : churn_prediction.risk_level === 'high'
              ? 'bg-orange-50 border-orange-500'
              : 'bg-yellow-50 border-yellow-500'
          }`}
        >
          <div className="flex">
            <AlertCircle
              className={`h-5 w-5 ${
                churn_prediction.risk_level === 'critical'
                  ? 'text-red-400'
                  : churn_prediction.risk_level === 'high'
                  ? 'text-orange-400'
                  : 'text-yellow-400'
              }`}
            />
            <div className="ml-3">
              <h3
                className={`text-sm font-medium ${
                  churn_prediction.risk_level === 'critical'
                    ? 'text-red-800'
                    : churn_prediction.risk_level === 'high'
                    ? 'text-orange-800'
                    : 'text-yellow-800'
                }`}
              >
                {churn_prediction.risk_level.toUpperCase()} Churn Risk Detected
              </h3>
              <div
                className={`mt-2 text-sm ${
                  churn_prediction.risk_level === 'critical'
                    ? 'text-red-700'
                    : churn_prediction.risk_level === 'high'
                    ? 'text-orange-700'
                    : 'text-yellow-700'
                }`}
              >
                <p>
                  Risk Score: {(churn_prediction.risk_score * 100).toFixed(0)}% |
                  Confidence: {(churn_prediction.confidence_level * 100).toFixed(0)}%
                </p>
                {churn_prediction.contributing_factors &&
                  Array.isArray(churn_prediction.contributing_factors) && (
                    <ul className="mt-2 list-disc list-inside">
                      {churn_prediction.contributing_factors.slice(0, 3).map((factor: any, i: number) => (
                        <li key={i}>{factor.factor || factor}</li>
                      ))}
                    </ul>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-blue-50 rounded-md p-3">
                <Calendar className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-5">
                <dl>
                  <dt className="text-sm font-medium text-gray-500">Total Sessions</dt>
                  <dd className="text-2xl font-semibold text-gray-900">
                    {tutor.total_sessions || 0}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-green-50 rounded-md p-3">
                <Star className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-5">
                <dl>
                  <dt className="text-sm font-medium text-gray-500">Avg Rating</dt>
                  <dd className="text-2xl font-semibold text-gray-900">
                    {tutor.average_rating?.toFixed(2) || 'N/A'}
                    {tutor.average_rating && (
                      <span className="text-sm text-gray-500">/5.0</span>
                    )}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-purple-50 rounded-md p-3">
                <TrendingUp className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-5">
                <dl>
                  <dt className="text-sm font-medium text-gray-500">Performance</dt>
                  <dd className="text-2xl font-semibold text-gray-900">
                    {tutor.average_performance_score?.toFixed(2) || 'N/A'}
                    {tutor.average_performance_score && (
                      <span className="text-sm text-gray-500">/5.0</span>
                    )}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-orange-50 rounded-md p-3">
                <AlertCircle className="h-6 w-6 text-orange-600" />
              </div>
              <div className="ml-5">
                <dl>
                  <dt className="text-sm font-medium text-gray-500">Coaching Alerts</dt>
                  <dd className="text-2xl font-semibold text-gray-900">
                    {coaching_opportunities.length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Key Metrics</h2>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <dt className="text-sm text-gray-500">No-Show Count</dt>
            <dd className="text-lg font-semibold text-gray-900">
              {tutor.no_show_count || 0}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">Reschedule Rate</dt>
            <dd className="text-lg font-semibold text-gray-900">
              {((tutor.reschedule_rate || 0) * 100).toFixed(1)}%
            </dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">First Sessions</dt>
            <dd className="text-lg font-semibold text-gray-900">
              {tutor.first_session_count || 0}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">Poor First Sessions</dt>
            <dd className="text-lg font-semibold text-gray-900">
              {tutor.poor_first_session_count || 0}
            </dd>
          </div>
        </dl>
      </div>

      {/* Coaching Opportunities */}
      {coaching_opportunities.length > 0 && (
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Active Coaching Opportunities
          </h2>
          <div className="space-y-3">
            {coaching_opportunities.map((opp) => (
              <div
                key={opp.id}
                className={`border rounded-lg p-4 ${getSeverityColor(opp.severity)}`}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getRiskLevelColor(
                          opp.severity
                        )}`}
                      >
                        {opp.severity.toUpperCase()}
                      </span>
                      <span className="ml-2 text-xs text-gray-600">
                        {format(new Date(opp.created_at), 'MMM d, yyyy')}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-medium text-gray-900">
                      {opp.opportunity_type.replace(/_/g, ' ').toUpperCase()}
                    </h3>
                    <p className="mt-1 text-sm text-gray-700">{opp.description}</p>
                    <p className="mt-2 text-sm font-medium text-gray-800">
                      Recommended Action: {opp.recommended_action}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Sessions */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Sessions</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                  Date
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                  Status
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                  Rating
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                  AI Score
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                  First Session
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {recent_sessions.map((session) => (
                <tr key={session.id}>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {format(new Date(session.scheduled_at), 'MMM d, yyyy')}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        session.status === 'completed'
                          ? 'bg-green-100 text-green-800'
                          : session.status === 'no_show'
                          ? 'bg-red-100 text-red-800'
                          : session.status === 'rescheduled'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {session.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {session.rating ? `${session.rating}/5` : '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {session.overall_score ? `${session.overall_score.toFixed(1)}/5` : '-'}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {session.is_first_session ? (
                      <span className="text-blue-600 font-medium">Yes</span>
                    ) : (
                      <span className="text-gray-400">No</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
