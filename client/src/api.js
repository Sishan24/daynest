const call = async (path, method = 'GET', body) => {
  const res = await fetch('/api' + path, {
    method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (localStorage.token || '') },
    body: body && JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
};
export const api = {
  sendOtp: phone => call('/auth/send-otp', 'POST', { phone }),
  verify: b => call('/auth/verify', 'POST', b),
  tasks: () => call('/tasks'),
  addTask: b => call('/tasks', 'POST', b),
  delTask: id => call('/tasks/' + id, 'DELETE'),
  logs: year => call('/logs?year=' + year),
  toggle: (task, date) => call('/logs/toggle', 'POST', { task, date })
};
