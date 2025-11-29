# Use a small Node.js image as the base
FROM node:20-alpine

# Create a working directory inside the container
WORKDIR /app

# Copy package files first
COPY package*.json ./

# Install only production dependencies
RUN npm install --only=production

# Copy the rest of the application files
COPY . .

# Expose port 3000 from the container
EXPOSE 3000

# Start the server
CMD ["node", "server.js"]
