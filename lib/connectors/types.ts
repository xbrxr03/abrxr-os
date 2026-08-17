export type ConnectorState = 'connected' | 'error' | 'available' | 'not_configured';

export type ConnectorKind =
  | 'brain'
  | 'orchestration'
  | 'social'
  | 'local'
  | 'email'
  | 'calendar'
  | 'slack'
  | 'payments'
  | 'notion'
  | 'crm'
  | 'ads'
  | 'creative'
  | 'knowledge';

export type ConnectorStatus = {
  id: string;
  name: string;
  kind: ConnectorKind;
  state: ConnectorState;
  detail: string;
  meta?: Record<string, string | number>;
};
