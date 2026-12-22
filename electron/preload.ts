import { contextBridge, ipcRenderer } from 'electron';
import type { Bridge } from '../shared/types';

const call = (channel: string) => (...args: unknown[]) => ipcRenderer.invoke(channel, ...args) as Promise<any>;

const bridge: Bridge = {
  health: call('health'),
  state: call('state'),
  setup: call('setup'),
  login: call('login'),
  logout: call('logout'),
  users: { list: call('users:list'), create: call('users:create'), update: call('users:update'), remove: call('users:remove') },
  tokens: {
    list: call('tokens:list'), save: call('tokens:save'), remove: call('tokens:remove'),
    test: call('tokens:test'), client: call('tokens:client'),
  },
  data: { load: call('data:load'), confirmParcel: call('data:confirmParcel'), updateStock: call('data:updateStock') },
};

contextBridge.exposeInMainWorld('attari', bridge);
