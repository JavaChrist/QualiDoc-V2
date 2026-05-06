import { create } from 'zustand';

export const useUiStore = create((set) => ({
  rightPanelOpen: true,
  selectedSectionId: null,
  selectedStepId: null,
  toast: null,
  toggleRightPanel: () => set((s) => ({ rightPanelOpen: !s.rightPanelOpen })),
  selectSection: (id) => set({ selectedSectionId: id, selectedStepId: null }),
  selectStep: (sectionId, stepId) => set({ selectedSectionId: sectionId, selectedStepId: stepId }),
  notify: (type, message) => {
    set({ toast: { type, message, ts: Date.now() } });
    setTimeout(() => set({ toast: null }), 3500);
  },
  clearToast: () => set({ toast: null }),
}));
