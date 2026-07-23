import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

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
  let statusCode = err.statusCode ?? 500;
  let message = err.message ?? 'Internal Server Error';
  let details = err.details ?? null;

  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 422;
    message = 'Validation failed';
    details = Object.fromEntries(
      Object.entries(err.errors).map(([key, e]) => [key, e.message]),
    );
  }

  if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  if (err.code === 11000) {
    statusCode = 409;
    message = 'Duplicate field value';
    details = err.keyValue;
  }

  if (!(err instanceof AppError) && statusCode === 500) {
    message = 'Internal Server Error';
    details = null;
  }

  if (env.NODE_ENV === 'development') {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details && { details }),
  });
}