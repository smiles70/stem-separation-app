module.exports = {
  apps: [{
    name: 'server',
    script: './server.js',
    env: {
      NODE_ENV: 'production',
      ELEVENLABS_API_KEY: 'ec30189a5902e55c42ac23e311b6b9c955c2b49dd1ca77eae89a969e8dd4e2e5'
    }
  }]
};
