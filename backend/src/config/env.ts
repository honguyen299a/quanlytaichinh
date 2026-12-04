import 'dotenv/config';

export function validateEnv(input: NodeJS.ProcessEnv = process.env) {
  const required = ['DATABASE_HOST', 'DATABASE_USERNAME', 'DATABASE_PASSWORD', 'DATABASE_NAME', 'JWT_SECRET', 'JWT_REFRESH_SECRET', 'REDIS_HOST', 'FRONTEND_URL'];
  const missing = required.filter(k => !input[k]?.trim());
  if (missing.length) throw new Error(`ENV_CONFIGURATION_ERROR: Thiếu ${missing.join(', ')}. Sao chép .env.example thành .env và điền giá trị.`);
  for (const key of ['JWT_SECRET', 'JWT_REFRESH_SECRET']) {
    if (input[key]!.length < 32) throw new Error(`ENV_CONFIGURATION_ERROR: ${key} cần ít nhất 32 ký tự ngẫu nhiên.`);
  }
  if (input.JWT_SECRET === input.JWT_REFRESH_SECRET) throw new Error('ENV_CONFIGURATION_ERROR: Hai JWT secret phải khác nhau.');
  for (const key of ['PORT', 'DATABASE_PORT', 'REDIS_PORT', 'SMTP_PORT']) {
    const n = Number(input[key] || ({ PORT: 3000, DATABASE_PORT: 3306, REDIS_PORT: 6379, SMTP_PORT: 587 }[key]));
    if (!Number.isInteger(n) || n < 1 || n > 65535) throw new Error(`ENV_CONFIGURATION_ERROR: ${key} không hợp lệ.`);
  }
  if (!/^https?:\/\//.test(input.FRONTEND_URL!)) throw new Error('ENV_CONFIGURATION_ERROR: FRONTEND_URL phải là HTTP(S) URL.');
  if (input.SMTP_HOST && (!input.SMTP_FROM || (!!input.SMTP_USER !== !!input.SMTP_PASSWORD))) throw new Error('SMTP_CONFIGURATION_ERROR: Cần SMTP_FROM và cặp SMTP_USER/SMTP_PASSWORD nếu sử dụng xác thực.');
  return input;
}

export const redisOptions = () => ({ host: process.env.REDIS_HOST || '127.0.0.1', port: Number(process.env.REDIS_PORT || 6379), password: process.env.REDIS_PASSWORD || undefined });
