import axios from "axios";

const API_BASE_URL = `http://${window.location.hostname}:8010`;

export const api = axios.create({
  baseURL: API_BASE_URL,
});