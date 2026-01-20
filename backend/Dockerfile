# Use an official Python runtime as a parent image
# Using Bullseye (Debian 11) to support ODBC Driver 17
FROM python:3.11-slim-bullseye

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV ACCEPT_EULA=Y

# Set work directory
WORKDIR /app

# Install system dependencies
# We need curl and gnupg to add the Microsoft repo, and unixodbc-dev for pyodbc
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    gnupg2 \
    unixodbc-dev \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Add Microsoft SQL Server ODBC Driver 17 Repository
RUN apt-get update && apt-get install -y --no-install-recommends curl gnupg2 ca-certificates unixodbc-dev build-essential

# Legacy key method for Debian 11
RUN curl https://packages.microsoft.com/keys/microsoft.asc | apt-key add -
RUN curl https://packages.microsoft.com/config/debian/11/prod.list > /etc/apt/sources.list.d/mssql-release.list

RUN apt-get update \
    && ACCEPT_EULA=Y apt-get install -y --no-install-recommends msodbcsql17 \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy project
COPY . .

# Expose port
EXPOSE 8000

# Run commands
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
