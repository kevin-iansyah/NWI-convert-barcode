export const useApi = () => {
  const config = useRuntimeConfig();
  const token = useCookie('qc_checksheet_token');

  return $fetch.create({
    baseURL: config.public.apiBaseUrl,
    onRequest({ options }) {
      if (token.value) {
        const headers = new Headers(options.headers);
        headers.set('Authorization', `Bearer ${token.value}`);
        options.headers = headers;
      }
    },
  });
};
