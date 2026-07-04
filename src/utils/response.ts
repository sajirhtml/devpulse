export const sendSuccess = (res: any, statusCode: number, message: string, data?: any) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
};

export const sendError = (res: any, statusCode: number, message: string, errors?: any) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors
  });
};
