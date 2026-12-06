import React from 'react';

const LoadingSpinner = ({ message = 'Loading...', fullScreen = false }) => {
  return (
    <div className={`spinner-container ${fullScreen ? 'spinner-fullscreen' : ''}`}>
      <div className="loading-spinner"></div>
      {message && <p className="spinner-message">{message}</p>}
    </div>
  );
};

export default LoadingSpinner;
