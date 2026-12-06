const sendResponse = (res, statusCode, message = null, data = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    statusCode,
  });
};

export default sendResponse;
