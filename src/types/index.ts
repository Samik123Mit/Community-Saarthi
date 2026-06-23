export interface OfficerNote {
  text: string;
  timestamp: string;
  author: string;
}

export type IncidentCause = 'pothole' | 'water_leakage' | 'broken_streetlight' | 'garbage_dump' | 'road_damage' | 'drainage_issue' | 'public_safety' | 'encroachment' | 'other';
export type IncidentStatus = 'reported' | 'verified' | 'in_progress' | 'resolved';
export type Priority = 'High' | 'Medium' | 'Low';
export type ImpactLevel = 'High' | 'Medium' | 'Low';

export interface Incident {
  id: string;
  cause: IncidentCause;
  corridor: string;
  junction: string;
  address: string;
  lat: number;
  lng: number;
  priority: Priority;
  status: IncidentStatus;
  requiresRoadClosure: boolean;
  vehicleType?: string;
  vehicleNumber?: string;
  breakdownReason?: string;
  description: string;
  direction: string;
  timeOfIncident: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  resolutionTimeMin?: number;
  impactScore: number;
  impactLevel: ImpactLevel;
  officerNotes: OfficerNote[];
  mediaUrl?: string;
  aiAnalysis?: {
    issue_type: string;
    severity: string;
    department: string;
    summary: string;
    priority_score: number;
    recommendation: string;
  };
  resolvedMediaUrl?: string;
  verificationCount: number;
}


export type EventType = 'cricket_match'|'political_rally'|'kambala'|'concert'|'religious_procession'|'marathon'|'construction_permit'|'vip_movement'|'other';
export type CrowdSize = 'Small'|'Medium'|'Large'|'Massive';
export type EventStatus = 'planned'|'active'|'completed';

export interface CongestionWindow {
  preBuildupMins: number;
  peakDurationMins: number;
  dispersalMins: number;
}

export interface TrafficEvent {
  id: string;
  name: string;
  type: EventType;
  venue: string;
  lat: number;
  lng: number;
  date: string;
  startTime: string;
  endTime: string;
  crowdSize: CrowdSize;
  affectedCorridors: string[];
  status: EventStatus;
  impactLevel?: ImpactLevel;
  predictedScore?: number;
  officersDeployed?: number;
  // Planning details (Gap 1 + 3)
  plannedOfficers?: number;
  predictedDelayStr?: string;
  predictedBarricades?: number;
  congestionWindow?: CongestionWindow;
  // Actual outcome (Gap 2 + 5 — learning loop)
  actualOfficers?: number;
  actualIncidents?: number;
  actualDelayMins?: number;
}
