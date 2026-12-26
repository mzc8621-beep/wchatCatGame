// Optional diagnostic endpoint. Gameplay does not start a worker.
worker.onMessage(message => {
  if (message && message.type === 'ping') worker.postMessage({ type: 'pong' });
});
