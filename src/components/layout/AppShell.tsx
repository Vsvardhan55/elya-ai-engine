import React from 'react';
import { CosmicBackground } from '../cosmic/CosmicBackground';
import { Sidebar, SidebarProps } from './Sidebar';
import { Header, HeaderProps } from './Header';

interface AppShellProps {
  sidebar: SidebarProps;
  header: HeaderProps;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ sidebar, header, children }) => (
  <div className="relative flex h-screen w-screen overflow-hidden elya-canvas-bg text-[#FFFFFF] font-sans">
    <CosmicBackground variant="workspace" />

    <Sidebar {...sidebar} />

    <div className="relative z-10 flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden">
      <Header {...header} />
      <div className="flex-1 flex min-h-0 overflow-hidden">{children}</div>
    </div>
  </div>
);
