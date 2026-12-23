export type SettingType = 'text' | 'textarea' | 'number' | 'boolean' | 'secret' | 'select';

export interface SettingDefinition {
  key: string;
  group: 'ai' | 'embedding' | 'rag' | 'langsmith' | 'site' | 'booking' | 'payment' | 'storage';
  label: string;
  type: SettingType;
  value: string | number | boolean;
  description?: string;
  options?: string[];
}

export interface SettingView extends SettingDefinition {
  isSecret: boolean;
  isSet: boolean;
}
