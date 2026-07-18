// Simple global notification store using a pub/sub pattern
const listeners = new Set();
let notifications = [];

export const notificationStore = {
  push(msg, icon = 'check') {
    const id = Date.now() + Math.random();
    notifications = [...notifications, { id, msg, icon }];
    listeners.forEach(fn => fn([...notifications]));
  },
  dismiss(id) {
    notifications = notifications.filter(n => n.id !== id);
    listeners.forEach(fn => fn([...notifications]));
  },
  subscribe(fn) {
    listeners.add(fn);
    fn([...notifications]);
    return () => listeners.delete(fn);
  },
};