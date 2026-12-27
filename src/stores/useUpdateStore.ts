import { create } from 'zustand';
import type { AppUpdateInfo } from '../services/UpdateCheckService';

interface UpdateStoreState {
  visible: boolean;
  update: AppUpdateInfo | null;
  showUpdate: (update: AppUpdateInfo) => void;
  hideUpdate: () => void;
}

export const useUpdateStore = create<UpdateStoreState>((set) => ({
  visible: false,
  update: null,
  showUpdate: (update) => set({ visible: true, update }),
  hideUpdate: () => set({ visible: false }),
}));
