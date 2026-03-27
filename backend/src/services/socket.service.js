let ioInstance = null;

export const configureSocket = (io) => {
  ioInstance = io;

  io.on('connection', (socket) => {
    socket.emit('socket:ready', { socketId: socket.id });

    socket.on('project:join', (projectId) => {
      if (projectId) {
        socket.join(`project:${projectId}`);
      }
    });

    socket.on('project:leave', (projectId) => {
      if (projectId) {
        socket.leave(`project:${projectId}`);
      }
    });
  });
};

export const emitProjectEvent = (projectId, eventName, payload) => {
  if (!ioInstance || !projectId) {
    return;
  }

  ioInstance.to(`project:${projectId}`).emit(eventName, payload);
};
