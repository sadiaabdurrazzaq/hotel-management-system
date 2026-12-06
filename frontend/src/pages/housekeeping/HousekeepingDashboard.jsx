/* ============================================================
   src/pages/housekeeping/HousekeepingDashboard.jsx
   Overview of the cleaning workload.

   GET /api/housekeeping/
   GET /api/rooms/
   ============================================================ */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { housekeepingApi, roomsApi } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import { ROOM_STATUS_LABELS } from '../../utils/format';

export default function HousekeepingDashboard() {
  const { user } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const [taskData, roomData] = await Promise.all([
          housekeepingApi.tasks(),
          roomsApi.list()
        ]);

        if (!active) return;

        setTasks(Array.isArray(taskData) ? taskData : []);
        setRooms(Array.isArray(roomData) ? roomData : []);
      } catch (loadError) {
        if (active) setError(loadError.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  if (loading) return <Loading label="Loading your dashboard…" />;

  const mine = tasks.filter((task) => task.assigned_to === user.id);
  const unassigned = tasks.filter((task) => !task.assigned_to);
  const needsCleaning = rooms.filter((room) => room.status === 'cleaning');
  const available = rooms.filter((room) => room.status === 'available');

  const roomFor = (id) => rooms.find((room) => room.id === id) || null;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Housekeeping</div>
          <h1>Hello, {user.username}</h1>
          <p className="sub">
            {tasks.length === 0
              ? 'Nothing in the queue right now.'
              : tasks.length +
                ' task' +
                (tasks.length === 1 ? '' : 's') +
                ' waiting for attention.'}
          </p>
        </div>

        <Link to="/housekeeping/tasks" className="btn btn-gold">
          Open the queue
        </Link>
      </div>

      {error ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="error" onClose={() => setError('')}>
            {error}
          </Alert>
        </div>
      ) : null}

      <div className="grid grid-stats" style={{ marginBottom: 24 }}>
        <StatCard
          label="Tasks in my queue"
          value={tasks.length}
          hint="Unassigned plus mine"
          tone="navy"
        />
        <StatCard
          label="Assigned to me"
          value={mine.length}
          hint="Waiting on you"
          tone="green"
        />
        <StatCard
          label="Unassigned"
          value={unassigned.length}
          hint="Anyone can take these"
          tone="orange"
        />
        <StatCard
          label={ROOM_STATUS_LABELS.cleaning}
          value={needsCleaning.length}
          hint="Rooms out of service"
          tone="red"
        />
        <StatCard
          label={ROOM_STATUS_LABELS.available}
          value={available.length}
          hint="Back in service"
          tone="blue"
        />
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-head">
          <h2>Next up</h2>
          <Link to="/housekeeping/tasks" className="btn btn-ghost btn-sm">
            View all tasks
          </Link>
        </div>

        {tasks.length === 0 ? (
          <EmptyState
            mark="✓"
            title="All rooms are clear"
            message="A task is created automatically whenever reception checks a guest out."
          />
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 520 }}>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Room</th>
                  <th>Floor</th>
                  <th>Assignment</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {tasks.slice(0, 8).map((task) => {
                  const room = roomFor(task.room);

                  return (
                    <tr key={task.id}>
                      <td>#{task.id}</td>
                      <td className="bold">
                        {room ? room.room_number : '#' + task.room}
                        {room ? (
                          <div className="small text-muted">{room.room_type_name}</div>
                        ) : null}
                      </td>
                      <td>{room ? room.floor : '—'}</td>
                      <td>
                        {task.assigned_to === user.id ? (
                          <span className="badge badge-green">Mine</span>
                        ) : (
                          <span className="badge badge-orange">Unassigned</span>
                        )}
                      </td>
                      <td className="actions">
                        <Link to="/housekeeping/tasks" className="btn btn-outline btn-sm">
                          Open
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Rooms needing cleaning</h2>
          <span className="badge badge-orange">{needsCleaning.length}</span>
        </div>

        {needsCleaning.length === 0 ? (
          <EmptyState
            mark="▦"
            title="No rooms are out of service"
            message="Every room on the property is either available, reserved or occupied."
          />
        ) : (
          <div className="card-body">
            <div className="grid grid-cards">
              {needsCleaning.map((room) => (
                <div className="room-tile s-cleaning" key={room.id}>
                  <div className="row-between">
                    <div>
                      <div className="rt-num">{room.room_number}</div>
                      <div className="rt-type">
                        {room.room_type_name} · Floor {room.floor}
                      </div>
                    </div>
                    <StatusBadge kind="room" value={room.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
