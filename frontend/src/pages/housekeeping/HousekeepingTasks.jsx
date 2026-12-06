/* ============================================================
   src/pages/housekeeping/HousekeepingTasks.jsx
   The cleaning queue.

   GET  /api/housekeeping/                — pending tasks that are
          unassigned or assigned to the logged-in employee
   POST /api/housekeeping/<id>/complete/  — completes the task and
          returns the room to available

   The backend will not hand over another employee's task, so this
   page also separates "mine" from "unassigned" and never offers a
   complete button for someone else's work.
   ============================================================ */

import { useEffect, useMemo, useState } from 'react';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Loading, { InlineLoading } from '../../components/Loading';
import Modal from '../../components/Modal';
import { TaskBadge } from '../../components/StatusBadge';
import { housekeepingApi, roomsApi } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import { ROOM_STATUS_LABELS } from '../../utils/format';

export default function HousekeepingTasks() {
  const { user } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [confirming, setConfirming] = useState(null);
  const [working, setWorking] = useState(false);
  const [modalError, setModalError] = useState('');

  async function load() {
    setLoading(true);
    setError('');

    try {
      const [taskData, roomData] = await Promise.all([
        housekeepingApi.tasks(),
        roomsApi.list()
      ]);

      setTasks(Array.isArray(taskData) ? taskData : []);
      setRooms(Array.isArray(roomData) ? roomData : []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const roomFor = (id) => rooms.find((room) => room.id === id) || null;

  const mine = useMemo(
    () => tasks.filter((task) => task.assigned_to === user.id),
    [tasks, user.id]
  );

  const unassigned = useMemo(
    () => tasks.filter((task) => !task.assigned_to),
    [tasks]
  );

  async function completeTask() {
    setModalError('');
    setWorking(true);

    try {
      const result = await housekeepingApi.complete(confirming.id);

      setSuccess(
        result.message +
          ' Room ' +
          result.room_number +
          ' is ' +
          (ROOM_STATUS_LABELS[result.room_status] || result.room_status).toLowerCase() +
          ' again.'
      );

      setConfirming(null);
      await load();
    } catch (completeError) {
      setModalError(completeError.message);
    } finally {
      setWorking(false);
    }
  }

  function renderList(rows, emptyProps) {
    if (rows.length === 0) return <EmptyState {...emptyProps} />;

    return (
      <div className="table-wrap">
        <table className="table" style={{ minWidth: 520 }}>
          <thead>
            <tr>
              <th>Task</th>
              <th>Room</th>
              <th>Booking</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((task) => {
              const room = roomFor(task.room);

              return (
                <tr key={task.id}>
                  <td className="bold">#{task.id}</td>
                  <td>
                    <span style={{ fontSize: '1.02rem', fontWeight: 600 }}>
                      {room ? room.room_number : '#' + task.room}
                    </span>
                    {room ? (
                      <div className="small text-muted">
                        {room.room_type_name} · Floor {room.floor}
                      </div>
                    ) : null}
                  </td>
                  <td>#{task.booking}</td>
                  <td>
                    <TaskBadge value={task.status} />
                    <div className="small text-muted">
                      {task.assigned_to === user.id
                        ? 'Assigned to you'
                        : task.assigned_to
                        ? 'Assigned to another employee'
                        : 'Unassigned'}
                    </div>
                  </td>
                  <td className="actions">
                    <button
                      type="button"
                      className="btn btn-green btn-sm"
                      onClick={() => {
                        setConfirming(task);
                        setModalError('');
                      }}
                    >
                      Mark as cleaned
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  if (loading) return <Loading label="Loading the cleaning queue…" />;

  const confirmRoom = confirming ? roomFor(confirming.room) : null;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Housekeeping</div>
          <h1>Cleaning tasks</h1>
          <p className="sub">
            {tasks.length} room{tasks.length === 1 ? '' : 's'} waiting. Completing a
            task returns the room to service straight away.
          </p>
        </div>

        <button type="button" className="btn btn-outline" onClick={load}>
          Refresh
        </button>
      </div>

      {success ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="success" onClose={() => setSuccess('')}>
            {success}
          </Alert>
        </div>
      ) : null}

      {error ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="error" onClose={() => setError('')}>
            {error}
          </Alert>
        </div>
      ) : null}

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-head">
          <h2>My tasks</h2>
          <span className="badge badge-green">{mine.length}</span>
        </div>

        {renderList(mine, {
          mark: '✓',
          title: 'Nothing assigned to you',
          message:
            'A task becomes yours the moment you complete it from the unassigned queue below.'
        })}
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Unassigned queue</h2>
          <span className="badge badge-orange">{unassigned.length}</span>
        </div>

        {renderList(unassigned, {
          mark: '○',
          title: 'The queue is clear',
          message:
            'New tasks appear automatically whenever reception checks a guest out of a room.'
        })}
      </div>

      <p className="small text-muted" style={{ marginTop: 16 }}>
        You only ever see unassigned tasks and tasks assigned to you. Another
        employee's assigned work is hidden by the backend and cannot be completed from
        here.
      </p>

      {/* ---------- Confirmation ---------- */}
      {confirming ? (
        <Modal
          title={'Complete cleaning task #' + confirming.id}
          onClose={() => setConfirming(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setConfirming(null)}
                disabled={working}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-green"
                onClick={completeTask}
                disabled={working}
              >
                {working ? <InlineLoading label="Saving…" /> : 'Yes, it is clean'}
              </button>
            </>
          }
        >
          {modalError ? (
            <div style={{ marginBottom: 16 }}>
              <Alert type="error">{modalError}</Alert>
            </div>
          ) : null}

          <ul className="summary-list">
            <li>
              <span>Room</span>
              <span>
                {confirmRoom
                  ? confirmRoom.room_number + ' · ' + confirmRoom.room_type_name
                  : '#' + confirming.room}
              </span>
            </li>
            <li>
              <span>Floor</span>
              <span>{confirmRoom ? confirmRoom.floor : '—'}</span>
            </li>
            <li>
              <span>Raised by booking</span>
              <span>#{confirming.booking}</span>
            </li>
          </ul>

          <div style={{ marginTop: 16 }}>
            <Alert type="info">
              The task is recorded against your account and the room becomes{' '}
              <strong>available</strong> immediately, so reception can sell it again.
            </Alert>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
