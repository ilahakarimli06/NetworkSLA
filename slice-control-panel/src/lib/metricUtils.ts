import { MetricType } from "../types/api"

export const getUnitOptions = (metricType: string) => {
  const raw = (metricType ?? "").toString().trim()
  if (raw === "") {
    return [] // Return empty array instead of placeholder text
  }
  const normalized = raw.toUpperCase().replace(/\s+/g, "_") as MetricType
  
  switch (normalized) {
    case MetricType.LATENCY:
    case MetricType.JITTER:
    case MetricType.ONE_WAY_DELAY:
    case MetricType.ROUND_TRIP_TIME:
    case MetricType.TRANSMISSION_DELAY:
    case MetricType.CONNECTION_SETUP_TIME:
      return ["ms", "μs", "s"]
    case MetricType.THROUGHPUT:
    case MetricType.BANDWIDTH:
    case MetricType.DATA_RATE:
      return ["Mbps", "Gbps", "Kbps"]
    case MetricType.AVAILABILITY:
    case MetricType.RELIABILITY:
    case MetricType.UPTIME:
    case MetricType.PACKET_LOSS_RATE:
    case MetricType.DUPLICATION_RATE:
    case MetricType.OUT_OF_ORDER_RATE:
    case MetricType.BIT_ERROR_RATE:
    case MetricType.FAILURE_RATE:
      return ["%"]
    case MetricType.FRAME_RATE:
      return ["fps"]
    case MetricType.MEAN_OPINION_SCORE:
      return ["MOS"]
    default:
      return ["ms", "μs", "s", "Mbps", "Gbps", "Kbps", "%", "fps", "MOS"]
  }
}
