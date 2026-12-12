let ioInstance = null;

export const setIO = (io) => {
  ioInstance = io;
};

export const getIO = () => ioInstance;

export const emitQueueUpdate = (payload = {}) => {
  if (!ioInstance) return;
  ioInstance.emit("queue:update", payload);
};
