FROM atendai/evolution-api:latest

# Fix: QR Code Infinite Reconnection Loop (PR #2365)
# Patch the compiled JS to prevent reconnection before QR is generated
RUN sed -i 's/if(connection==="close"){const statusCode/if(connection==="close"){const isInitialConnection=!this.instance.wuid\&\&this.instance.qrcode?.count===0;if(isInitialConnection){this.logger.info("Initial connection closed, waiting for QR code generation...");return}const statusCode/' /evolution/dist/main.js
