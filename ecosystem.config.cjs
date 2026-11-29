module.exports = {
  apps: [
    {
      name: "netrixo",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000",
      instances: 1,
      env: { NODE_ENV: "production" },
    },
  ],
};
