// Global Error Middleware
const errorHandler = (err, req, res, next) => {
  console.error("Global Error Handler Catch:", err.message);

  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  
  res.status(statusCode).json({
    message: err.message || "Internal Server Error",
    stack: process.env.NODE_ENV === "production" ? null : err.stack,
  });
};

module.exports = errorHandler;
