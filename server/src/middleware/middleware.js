import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';
import { DB_ERRORS } from '../constants.js';
import { Db } from 'mongodb';

// validation middleware
export function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!result.success) {
      const details = result.error.flatten().fieldErrors;
      return next(new AppError('Validation failed', 400, details));
    }

    const { body, query, params } = result.data;
    if (body) req.body = body;
    if (query) req.query = query;
    if (params) req.params = params;

    next();
  };
}

// not found middleware
export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method}, ${req.originalUrl}`, 404));
}

// error handler middleware
export function errorHandler(err, req, res, _next) {
  console.error(`Main problem from errorHandler\n\n ${err}`);

  let statusCode = err.statusCode ?? 500;
  let message = err.message ?? 'Internal Server Error';
  let details = err.details ?? null;

  // check if the problem is from db
  const mapped = DB_ERRORS[err.code];
  if (mapped) {
    statusCode = mapped.status;
    message = mapped.message;
    details = null;
  } else if (!(err instanceof AppError) && statusCode === 500) {
    message = 'Something went wrong. Please try again later.';
    details = null;
  }

  if (err instanceof mongoose.Error.CastError) {
    statusCode = DB_ERRORS.ECONNREFUSED.status;
    message = DB_ERRORS.ECONNREFUSED.message;
    console.error(`\n\nInvalid ${err.path}: ${err.value}`);
  }

  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 422;
    message = 'Validation failed';
    details = Object.fromEntries(
      Object.entries(err.errors).map(([key, e]) => [key, e.message]),
    );
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0];
    statusCode = 409;
    message = field ? `${field} already in use` : 'Duplicate field value';
    details = null;
    console.error(`\n\nDuplicate field value: ${field}`);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details && { details }),
  });
}
