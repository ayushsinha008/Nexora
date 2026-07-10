import React from 'react';

export default function GlobalMessengerPage() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8 bg-[#F4F7F9]">
      <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 shadow-sm">
        <span className="material-symbols-outlined text-primary text-3xl">forum</span>
      </div>
      <h2 className="text-2xl font-bold text-on-surface mb-2">Messenger is Project-Specific</h2>
      <p className="text-on-surface-variant max-w-md">
        To use the Messenger, please select one of your projects from the "Projects" menu on the left sidebar.
        Conversations are organized per project to keep your workspaces clean and focused.
      </p>
    </div>
  );
}
