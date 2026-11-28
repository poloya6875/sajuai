module.exports = ({ config }) => {
  const isGhPages = process.env.GH_PAGES === '1';
  return {
    ...config,
    experiments: {
      ...(config.experiments || {}),
      ...(isGhPages ? { baseUrl: '/sajuai' } : { baseUrl: undefined }),
    },
  };
};
