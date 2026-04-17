// Client API configuration
// Uses environment variables to determine backend URL

const API_URL = process.env.REACT_APP_API_URL || 
                (process.env.NODE_ENV === 'production' ? window.location.origin : 'http://localhost:5000');

export const getApiUrl = () => {
  return API_URL;
};

export const getFullApiUrl = (endpoint) => {
  return `${API_URL}${endpoint}`;
};

export default API_URL;
