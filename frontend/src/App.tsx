import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import TutorList from './pages/TutorList';
import TutorDetail from './pages/TutorDetail';
import CoachingOpportunities from './pages/CoachingOpportunities';
import Analytics from './pages/Analytics';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/tutors" element={<TutorList />} />
          <Route path="/tutors/:id" element={<TutorDetail />} />
          <Route path="/coaching" element={<CoachingOpportunities />} />
          <Route path="/analytics" element={<Analytics />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
