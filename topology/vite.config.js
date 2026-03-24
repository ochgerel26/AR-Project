import basicSsl from '@vitejs/plugin-basic-ssl';

export default {
  plugins: [basicSsl()],
  server: {
    https: true,
    host: 'localhost',
    port: 3000,
    open: true
  }
};