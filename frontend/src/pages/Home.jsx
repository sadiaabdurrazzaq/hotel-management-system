/* ============================================================
   src/pages/Home.jsx — public landing page
   ============================================================ */

import { Link } from 'react-router-dom';
import RoomTypeShowcase from '../components/RoomTypeShowcase';
import { photoFor } from '../config/roomImages';
import { useAuth } from '../context/AuthContext';
import { dashboardPathFor } from '../utils/format';

const FEATURES = [
  {
    mark: '⌕',
    title: 'Live room availability',
    text: 'Search by dates and guest count. Only rooms that are genuinely free for your stay are shown.'
  },
  {
    mark: '▤',
    title: 'Bookings in one place',
    text: 'Follow every reservation from pending through check-in to check-out.'
  },
  {
    mark: '✦',
    title: 'In-stay dining',
    text: 'Order food and drinks to your room while you are checked in, and see it on your bill.'
  },
  {
    mark: '≡',
    title: 'Clear billing',
    text: 'Room nights, food orders and extra charges, with payments and the balance still owed.'
  },
  {
    mark: '▦',
    title: 'Front-desk operations',
    text: 'Reception works the room board, walk-in bookings, check-in, check-out and payments.'
  },
  {
    mark: '✓',
    title: 'Housekeeping queue',
    text: 'Checkout raises a cleaning task automatically; the room reopens once it is done.'
  }
];

export default function Home() {
  const { isAuthenticated, user } = useAuth();

  /* If room photos have been supplied, the nicest one sits behind the
     headline under a dark wash. Otherwise the banner stays a flat colour. */
  const heroPhoto = photoFor('Suite') || photoFor('Deluxe') || photoFor('Standard');

  return (
    <>
      <section
        className={heroPhoto ? 'hero hero-photo' : 'hero'}
        style={heroPhoto ? { '--hero-url': 'url(' + heroPhoto + ')' } : undefined}
      >
        <div className="container">
          <div className="hero-inner">
          <div className="eyebrow">Grand Meridian Hotel</div>
          <h1>A single system for every part of the hotel</h1>
          <p>
            Guests book and order. Reception checks people in and out. Housekeeping
            clears rooms. Management keeps the whole property in view.
          </p>

          <div className="hero-actions">
            <Link to="/rooms" className="btn btn-gold">
              Check availability
            </Link>

            {isAuthenticated ? (
              <Link to={dashboardPathFor(user.role)} className="btn btn-outline" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.4)' }}>
                Go to my dashboard
              </Link>
            ) : (
              <Link to="/register" className="btn btn-outline" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.4)' }}>
                Create a guest account
              </Link>
            )}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Rooms we offer ---------- */}
      <section className="section">
        <div className="container">
          <div className="row-between" style={{ alignItems: 'flex-end' }}>
            <div className="section-head" style={{ marginBottom: 0 }}>
              <h2>Our rooms</h2>
              <p>
                Every room type at the Grand Meridian, with what it sleeps and what
                it costs a night.
              </p>
            </div>

            <Link to="/rooms" className="btn btn-outline">
              See what is free
            </Link>
          </div>

          <div style={{ marginTop: 26 }}>
            <RoomTypeShowcase />
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <h2>What the system covers</h2>
            <p>Four roles, each with the screens that role actually needs.</p>
          </div>

          <div className="grid grid-3">
            {FEATURES.map((feature) => (
              <div className="feature" key={feature.title}>
                <div className="f-mark" aria-hidden="true">
                  {feature.mark}
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="card card-pad row-between">
            <div>
              <h2 className="mb-0">Already have an account?</h2>
              <p className="text-muted mb-0">
                Guests, reception, housekeeping and management all sign in here.
              </p>
            </div>
            <Link to="/login" className="btn">
              Log in
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
