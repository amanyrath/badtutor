import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { getCoachingOpportunities, updateCoachingOpportunity } from '../services/api';
import { CoachingOpportunity } from '../types';
import { format } from 'date-fns';

export default function CoachingOpportunities() {
  const [opportunities, setOpportunities] = useState<CoachingOpportunity[]>([]);
  const [filter, setFilter] = useState<'all' | 'open' | 'in_progress' | 'resolved'>('open');
  const [loading, setLoading] = useState(true);

  const loadOpportunities = () => {
    const params = filter === 'all' ? {} : { status: filter };
    getCoachingOpportunities(params)
      .then(res => setOpportunities(res.data))
      .catch(err => console.error('Error loading coaching opportunities:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setLoading(true);
    loadOpportunities();
  }, [filter]);

  const handleStatusUpdate = async (id: number, status: string) => {
    try {
      await updateCoachingOpportunity(id, { status });
      loadOpportunities();
    } catch (err) {
      console.error('Error updating coaching opportunity:', err);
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

  const getTypeLabel = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading coaching opportunities...</div>
      </div>
    );
  }

  const stats = {
    all: opportunities.length,
    open: opportunities.filter(o => o.status === 'open').length,
    in_progress: opportunities.filter(o => o.status === 'in_progress').length,
    resolved: opportunities.filter(o => o.status === 'resolved').length,
  };

  const criticalCount = opportunities.filter(
    o => o.severity === 'critical' && o.status === 'open'
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Coaching Opportunities</h1>
        <p className="mt-2 text-gray-600">
          Identify and address tutor performance issues
        </p>
      </div>

      {/* Critical Alert */}
      {criticalCount > 0 && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
          <div className="flex">
            <AlertCircle className="h-5 w-5 text-red-400" />
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                {criticalCount} Critical Issues Require Immediate Attention
              </h3>
              <p className="mt-1 text-sm text-red-700">
                These are high-priority issues that may result in tutor churn if not addressed.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { key: 'open', label: 'Open', icon: AlertCircle },
            { key: 'in_progress', label: 'In Progress', icon: Clock },
            { key: 'resolved', label: 'Resolved', icon: CheckCircle },
            { key: 'all', label: 'All', icon: null },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key as any)}
                className={`
                  flex items-center py-4 px-1 border-b-2 font-medium text-sm
                  ${
                    filter === tab.key
                      ? 'border-primary-500 text-primary-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }
                `}
              >
                {Icon && <Icon className="h-4 w-4 mr-2" />}
                {tab.label}
                <span
                  className={`ml-2 py-0.5 px-2 rounded-full text-xs ${
                    filter === tab.key
                      ? 'bg-primary-100 text-primary-600'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {stats[tab.key as keyof typeof stats]}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Opportunities List */}
      <div className="space-y-4">
        {opportunities.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-500">
              No {filter !== 'all' ? filter : ''} coaching opportunities found
            </p>
          </div>
        ) : (
          opportunities.map((opp) => (
            <div
              key={opp.id}
              className={`bg-white shadow rounded-lg border-l-4 ${
                opp.severity === 'critical'
                  ? 'border-red-500'
                  : opp.severity === 'high'
                  ? 'border-orange-500'
                  : opp.severity === 'medium'
                  ? 'border-yellow-500'
                  : 'border-blue-500'
              } p-6`}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        opp.severity === 'critical'
                          ? 'bg-red-100 text-red-800'
                          : opp.severity === 'high'
                          ? 'bg-orange-100 text-orange-800'
                          : opp.severity === 'medium'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {opp.severity.toUpperCase()}
                    </span>
                    <span className="text-xs text-gray-500">
                      {getTypeLabel(opp.opportunity_type)}
                    </span>
                    <span className="text-xs text-gray-400">
                      {format(new Date(opp.created_at), 'MMM d, yyyy')}
                    </span>
                  </div>

                  <div className="mt-3">
                    <Link
                      to={`/tutors/${opp.tutor_id}`}
                      className="text-lg font-medium text-gray-900 hover:text-primary-600"
                    >
                      {opp.tutor_name || `Tutor ${opp.tutor_id}`}
                    </Link>
                    {opp.tutor_email && (
                      <p className="text-sm text-gray-500">{opp.tutor_email}</p>
                    )}
                  </div>

                  <div className="mt-3 space-y-2">
                    <div>
                      <h4 className="text-sm font-medium text-gray-700">Issue:</h4>
                      <p className="text-sm text-gray-900">{opp.description}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-700">
                        Recommended Action:
                      </h4>
                      <p className="text-sm text-gray-900">{opp.recommended_action}</p>
                    </div>
                  </div>
                </div>

                <div className="ml-6 flex flex-col items-end space-y-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      opp.status === 'open'
                        ? 'bg-gray-100 text-gray-800'
                        : opp.status === 'in_progress'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-green-100 text-green-800'
                    }`}
                  >
                    {opp.status.replace('_', ' ').toUpperCase()}
                  </span>

                  {opp.status === 'open' && (
                    <button
                      onClick={() => handleStatusUpdate(opp.id, 'in_progress')}
                      className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                    >
                      Start Working
                    </button>
                  )}

                  {opp.status === 'in_progress' && (
                    <button
                      onClick={() => handleStatusUpdate(opp.id, 'resolved')}
                      className="text-xs text-green-600 hover:text-green-700 font-medium"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
