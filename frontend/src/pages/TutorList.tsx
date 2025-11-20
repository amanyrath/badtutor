import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, TrendingDown, Calendar } from 'lucide-react';
import { getTutors, getTutorsAtRisk } from '../services/api';
import { Tutor } from '../types';

export default function TutorList() {
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [atRiskTutors, setAtRiskTutors] = useState<Tutor[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'all' | 'at-risk'>('all');

  useEffect(() => {
    Promise.all([getTutors(), getTutorsAtRisk()])
      .then(([tutorsRes, atRiskRes]) => {
        setTutors(tutorsRes.data);
        setAtRiskTutors(atRiskRes.data);
      })
      .catch(err => console.error('Error loading tutors:', err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading tutors...</div>
      </div>
    );
  }

  const displayTutors = view === 'at-risk' ? atRiskTutors : tutors;

  const getRiskBadge = (tutor: Tutor) => {
    if (tutor.no_show_count && tutor.no_show_count >= 2) {
      return { label: 'No-Show Risk', color: 'bg-red-100 text-red-800' };
    }
    if (tutor.reschedule_rate && tutor.reschedule_rate > 0.3) {
      return { label: 'High Reschedule', color: 'bg-orange-100 text-orange-800' };
    }
    if (
      tutor.poor_first_session_count &&
      tutor.first_session_count &&
      tutor.poor_first_session_count / tutor.first_session_count > 0.5
    ) {
      return { label: 'Poor First Sessions', color: 'bg-red-100 text-red-800' };
    }
    if (tutor.average_rating && tutor.average_rating < 3.5) {
      return { label: 'Low Rating', color: 'bg-yellow-100 text-yellow-800' };
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Tutors</h1>
          <p className="mt-2 text-gray-600">
            {view === 'all'
              ? 'Manage and monitor tutor performance'
              : 'Tutors requiring immediate attention'}
          </p>
        </div>
      </div>

      {/* View Toggle */}
      <div className="flex space-x-2">
        <button
          onClick={() => setView('all')}
          className={`px-4 py-2 rounded-md text-sm font-medium ${
            view === 'all'
              ? 'bg-primary-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          All Tutors ({tutors.length})
        </button>
        <button
          onClick={() => setView('at-risk')}
          className={`px-4 py-2 rounded-md text-sm font-medium flex items-center ${
            view === 'at-risk'
              ? 'bg-red-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          <AlertTriangle className="h-4 w-4 mr-2" />
          At Risk ({atRiskTutors.length})
        </button>
      </div>

      {/* At-Risk Alert */}
      {view === 'at-risk' && atRiskTutors.length > 0 && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
          <div className="flex">
            <AlertTriangle className="h-5 w-5 text-red-400" />
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                {atRiskTutors.length} tutors require immediate attention
              </h3>
              <p className="mt-1 text-sm text-red-700">
                These tutors show patterns indicating retention risks: poor first sessions,
                high reschedule rates, or no-show behavior.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tutors Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Tutor
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Sessions
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Avg Rating
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Performance
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Metrics
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {displayTutors.map((tutor) => {
              const riskBadge = getRiskBadge(tutor);
              return (
                <tr key={tutor.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {tutor.name}
                      </div>
                      <div className="text-sm text-gray-500">{tutor.email}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {tutor.completed_sessions || 0} / {tutor.total_sessions || 0}
                    </div>
                    <div className="text-xs text-gray-500">completed</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-900">
                        {tutor.average_rating?.toFixed(2) || 'N/A'}
                      </span>
                      {tutor.average_rating && (
                        <span className="text-xs text-gray-500 ml-1">/5.0</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-900">
                        {tutor.average_performance_score?.toFixed(2) || 'N/A'}
                      </span>
                      {tutor.average_performance_score && (
                        <span className="text-xs text-gray-500 ml-1">/5.0</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-xs space-y-1">
                      {tutor.no_show_count !== undefined && tutor.no_show_count > 0 && (
                        <div className="text-red-600">
                          {tutor.no_show_count} no-shows
                        </div>
                      )}
                      {tutor.reschedule_rate !== undefined && tutor.reschedule_rate > 0.2 && (
                        <div className="text-orange-600">
                          {(tutor.reschedule_rate * 100).toFixed(0)}% reschedule
                        </div>
                      )}
                      {tutor.poor_first_session_count !== undefined &&
                        tutor.poor_first_session_count > 0 && (
                          <div className="text-red-600">
                            {tutor.poor_first_session_count} poor 1st sessions
                          </div>
                        )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {riskBadge ? (
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${riskBadge.color}`}
                      >
                        {riskBadge.label}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Good Standing
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <Link
                      to={`/tutors/${tutor.id}`}
                      className="text-primary-600 hover:text-primary-900"
                    >
                      View Details
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {displayTutors.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg">
          <p className="text-gray-500">No tutors found</p>
        </div>
      )}
    </div>
  );
}
