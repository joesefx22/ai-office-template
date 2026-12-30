import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.TARGET_URL || "http://localhost:3000";
const PEAK_VUS = parseInt(__ENV.PEAK_VUS || "50", 10);

export const options = {
  stages: [
    { duration: "30s", target: Math.max(10, Math.floor(PEAK_VUS * 0.3)) }, // Warm-up
    { duration: "1m", target: PEAK_VUS },                                  // Sustained load
    { duration: "20s", target: PEAK_VUS * 2 },                             // Spike test
    { duration: "30s", target: 0 },                                        // Cool-down
  ],
  thresholds: {
    http_req_duration: ["p(95)<500", "p(99)<1200"], // Hard Gate: P95 under 500ms
    http_req_failed: ["rate<0.005"],                // Hard Gate: Error rate under 0.5%
  },
};

export default function () {
  // 1. Health check endpoint
  const healthRes = http.get(`${BASE_URL}/api/health`);
  check(healthRes, {
    "health status is 200": (r) => r.status === 200,
  });

  // 2. Main public landing/listing endpoint (customize per project)
  const homeRes = http.get(`${BASE_URL}/`);
  check(homeRes, {
    "home status is 200": (r) => r.status === 200,
  });

  sleep(1);
}