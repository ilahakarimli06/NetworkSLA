// Enums matching backend C# enums
export enum PriorityLevel {
  Level1 = 'Level1', // En yüksek öncelik  
  Level2 = 'Level2', // Orta öncelik
  Level3 = 'Level3'  // En düşük öncelik
}

export enum IsolationLevel {
  Hard = 'Hard', // Sert izolasyon - tamamen ayrı kaynaklar
  Soft = 'Soft'  // Yumuşak izolasyon - paylaşımlı kaynaklar
}

export enum TrafficProfile {
  eMBB = 'eMBB',   // Enhanced Mobile Broadband
  URLLC = 'URLLC', // Ultra-Reliable Low Latency Communication
  mMTC = 'mMTC'    // Massive Machine Type Communication
}

export enum ChargingPolicyType {
  Subscription = 'Subscription', // Abonelik bazlı ücretlendirme
  UsageBased = 'UsageBased'      // Kullanım bazlı ücretlendirme
}

export enum SchedulerAlgorithm {
  WeightedRoundRobin = 'WeightedRoundRobin', // Ağırlıklı sıralı döngü
  RoundRobin = 'RoundRobin',                 // Basit sıralı döngü
  ProportionalFair = 'ProportionalFair'      // Orantılı adil dağılım
}

export enum Status {
  Draft = 'Draft',
  Active = 'Active',
  Deactive = 'Deactive',
  Terminated = 'Terminated'
}

export enum SlaProfileStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  DEPRECATED = 'DEPRECATED'
}

export enum SLAProfileCategory {
  HighPerformance = 'HighPerformance',
  Standard = 'Standard',
  IoTOptimized = 'IoTOptimized',
  MissionCritical = 'MissionCritical',
  MassiveConnectivity = 'MassiveConnectivity',
  LatencySensitive = 'LatencySensitive',
  BandwidthIntensive = 'BandwidthIntensive',
  SecureComm = 'SecureComm',
  Vehicular = 'Vehicular',
  RemoteControl = 'RemoteControl',
  EnergyEfficient = 'EnergyEfficient'
}

export enum ObjectiveStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  DEPRECATED = 'DEPRECATED'
}

export enum MetricType {
  LATENCY = 'LATENCY',
  JITTER = 'JITTER',
  ONE_WAY_DELAY = 'ONE_WAY_DELAY',
  ROUND_TRIP_TIME = 'ROUND_TRIP_TIME',
  TRANSMISSION_DELAY = 'TRANSMISSION_DELAY',
  THROUGHPUT = 'THROUGHPUT',
  BANDWIDTH = 'BANDWIDTH',
  DATA_RATE = 'DATA_RATE',
  AVAILABILITY = 'AVAILABILITY',
  RELIABILITY = 'RELIABILITY',
  UPTIME = 'UPTIME',
  FAILURE_RATE = 'FAILURE_RATE',
  PACKET_LOSS_RATE = 'PACKET_LOSS_RATE',
  DUPLICATION_RATE = 'DUPLICATION_RATE',
  OUT_OF_ORDER_RATE = 'OUT_OF_ORDER_RATE',
  BIT_ERROR_RATE = 'BIT_ERROR_RATE',
  MEASUREMENT_ACCURACY = 'MEASUREMENT_ACCURACY',
  TIMESTAMP_ACCURACY = 'TIMESTAMP_ACCURACY',
  SERVICE_STABILITY = 'SERVICE_STABILITY',
  VARIANCE = 'VARIANCE',
  MEAN_OPINION_SCORE = 'MEAN_OPINION_SCORE',
  FRAME_RATE = 'FRAME_RATE',
  CONNECTION_SETUP_TIME = 'CONNECTION_SETUP_TIME',
  SESSION_CONTINUITY = 'SESSION_CONTINUITY'
}

// DTOs matching backend C# DTOs
export interface SlaObjectiveDto {
  id: string;
  slaProfileId: string;
  metricName: string;
  targetValue: number;
  unit: string;
  measurementInterval: string; // TimeSpan as ISO 8601 duration string
  metricType: MetricType;
  status: ObjectiveStatus;
  createdAt: string;
  updatedAt: string;
  
  // AI/LLM Inference fields
  direction?: string;
  justification?: string;
  sourceHint?: string;
  confidence?: string;
}

export interface SlaProfileDto {
  id: string;
  name: string;
  category: SLAProfileCategory;
  status: SlaProfileStatus;
  adjustmentFrequency: string; // TimeSpan as ISO 8601 duration string
  createdAt: string;
  updatedAt: string;
  objectives: SlaObjectiveDto[];
}

export interface CreateSlaProfileDto {
  name: string;
  category?: SLAProfileCategory; // Optional, defaults to Standard
  status?: SlaProfileStatus; // Optional, defaults to ACTIVE
  adjustmentFrequency: string; // TimeSpan as ISO 8601 duration string
  objectives?: CreateSlaObjectiveDto[]; // Optional list of objectives to create with the profile
}

export interface UpdateSlaProfileDto {
  name?: string;
  category?: SLAProfileCategory;
  status?: SlaProfileStatus;
  adjustmentFrequency?: string; // TimeSpan as ISO 8601 duration string
}

export interface CreateSlaObjectiveDto {
  metricName: string;
  targetValue: number;
  unit: string;
  measurementInterval?: string; // TimeSpan as ISO 8601 duration string, defaults to 1 minute
  metricType: MetricType;
  status?: ObjectiveStatus; // Optional, defaults to ACTIVE
  
  // AI/LLM Inference fields
  direction?: string;
  justification?: string;
  sourceHint?: string;
  confidence?: string;
}

export interface UpdateSlaObjectiveDto {
  metricName?: string;
  targetValue?: number;
  unit?: string;
  measurementInterval?: string; // TimeSpan as ISO 8601 duration string
  metricType?: MetricType;
  status?: ObjectiveStatus;
  
  // AI/LLM Inference fields
  direction?: string;
  justification?: string;
  sourceHint?: string;
  confidence?: string;
}

export interface AddObjectiveToProfileRequest {
  metricName: string;
  targetValue: number;
  unit: string;
  measurementInterval?: string; // TimeSpan as ISO 8601 duration string, defaults to 1 minute
}

export interface NetworkSliceDto {
  id: string;
  name: string;
  
  // 3GPP S-NSSAI
  sliceServiceType: number;
  sliceDifferentiator: string;
  
  // Bandwidth ve Rate
  bandwidthMhz: number;
  gbrKbps: number;
  mbrKbps: number;
  
  // Performance Requirements
  latencyRequirementMs: number;
  reliability: number;
  packetLossRate: number;
  
  // Slice Properties
  priority: PriorityLevel;
  isolation: IsolationLevel;
  coverageAreas: string[];
  
  // Traffic and Charging
  trafficProfile: TrafficProfile;
  chargingPolicy: ChargingPolicyType;
  
  // Scheduling
  scheduler: SchedulerAlgorithm;
  
  // Audit fields
  createdAt: string;
  updatedAt: string;
  
  // Status
  status: Status;
  
  // Resource Profile relationship
  resourceProfileId?: string;
  resourceProfileName?: string;
  
  // SLA Profile relationship
  slaProfileId?: string;
  slaProfile?: SlaProfileDto;
  
  // Application Type for rule-based NF instance selection
  applicationType?: string;
  
  // User count for QoS calculation
  userCount: number;
}

export interface CreateNetworkSliceDto {
  // Required fields for basic mode
  name: string;
  sliceServiceType: number;
  sliceDifferentiator: string;
  slaProfileId?: string; // Optional SLA Profile assignment
  
  // Advanced mode flag and options
  isAdvancedMode?: boolean;
  createNewResourceProfile?: boolean;
  existingResourceProfileId?: string;
  
  // Optional advanced fields
  bandwidthMhz?: number;
  gbrKbps?: number;
  mbrKbps?: number;
  latencyRequirementMs?: number;
  reliability?: number;
  packetLossRate?: number;
  priority?: PriorityLevel;
  isolation?: IsolationLevel;
  coverageAreas?: string[];
  trafficProfile?: TrafficProfile;
  chargingPolicy?: ChargingPolicyType;
  scheduler?: SchedulerAlgorithm;
  status?: Status;
}

export interface UpdateNetworkSliceDto {
  name?: string;
  sliceServiceType?: number;
  sliceDifferentiator?: string;
  bandwidthMhz?: number;
  gbrKbps?: number;
  mbrKbps?: number;
  latencyRequirementMs?: number;
  reliability?: number;
  packetLossRate?: number;
  priority?: PriorityLevel;
  isolation?: IsolationLevel;
  coverageAreas?: string[];
  trafficProfile?: TrafficProfile;
  chargingPolicy?: ChargingPolicyType;
  scheduler?: SchedulerAlgorithm;
  status?: Status;
  resourceProfileId?: string;
  slaProfileId?: string;
}

// API Response types
export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
}

export interface ApiError {
  message: string;
  status: number;
  details?: string;
}

// API Request configuration
export interface ApiRequestConfig {
  signal?: AbortSignal;
  timeout?: number;
}

// Profile Matching types
export interface RequiredMetricDto {
  name: string;
  requiredValue: number;
  direction: string;
  unit: string;
}

export interface ProfileMatchingRequestDto {
  requiredMetrics: RequiredMetricDto[];
  sliceType?: string;
  applicationType?: string;
}

export interface MetricScoreDto {
  metricName: string;
  requiredValue: number;
  profileValue: number;
  direction: string;
  distance: number;
  score: number;
  unit: string;
}

export interface ProfileMatchingResultDto {
  profile: SlaProfileDto;
  baseScore: number;
  bonus: number;
  finalScore: number;
  metricScores: MetricScoreDto[];
  mismatchReasons: string[];
  isRecommended: boolean;
}

export interface ProfileMatchingResponseDto {
  results: ProfileMatchingResultDto[];
  bestMatch?: ProfileMatchingResultDto;
  hasMatches: boolean;
  totalProfilesEvaluated: number;
}

 