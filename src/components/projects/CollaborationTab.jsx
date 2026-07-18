import db from '@/api/base44Client';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '@/lib/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Users, Plus, Mail, Shield, Eye, Pencil, Check, Clock, FolderOpen } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useSanctum } from '@/lib/SanctumContext';
import { getAuthorInfo } from '@/lib/communityHelpers';

export default function CollaborationTab() {
  const { user } = useAuth();
  const { profile } = useSanctum();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showInvite, setShowInvite] = useState(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('editor');

  // Projects owned by the user (where they can invite collaborators)
  const { data: myProjects = [] } = useQuery({
    queryKey: ['projects', user?.email],
    queryFn: () => db.entities.Project.filter({ created_by: user.email }, '-created_date'),
    enabled: !!user?.email,
  });

  // Collaborators for all my projects
  const { data: myCollaborators = [] } = useQuery({
    queryKey: ['myProjectCollaborators', user?.email],
    queryFn: async () => {
      const all = await db.entities.ProjectCollaborator.filter({}, '-created_date', 200);
      return all.filter(c => c.owner_email === user.email || c.collaborator_email === user.email);
    },
    enabled: !!user?.email,
  });

  // Projects I'm invited to collaborate on
  const invitedProjects = myCollaborators.filter(c => c.collaborator_email === user.email && c.owner_email !== user.email);

  const inviteCollaborator = useMutation({
    mutationFn: ({ project, email, role }) => db.entities.ProjectCollaborator.create({
      project_id: project.id,
      project_title: project.title,
      owner_email: user.email,
      collaborator_email: email,
      collaborator_name: email.split('@')[0],
      role,
      status: 'invited',
    }),
    onSuccess: async (_, { project, email }) => {
      queryClient.invalidateQueries({ queryKey: ['myProjectCollaborators', user.email] });
      // Backfill owner's existing drafts so the new collaborator can see them once they accept
      try {
        const drafts = await db.entities.Draft.filter({ project_id: project.id, created_by: user.email }, '-created_date', 500);
        if (drafts.length > 0) {
          await db.entities.Draft.bulkUpdate(
            drafts.map(d => ({
              id: d.id,
              collaborator_emails: [...new Set([...(d.collaborator_emails || []), email])],
            }))
          );
        }
      } catch {}
      setShowInvite(null);
      setInviteEmail('');
      toast.success('Collaborator invited!');
    },
    onError: () => toast.error('Failed to invite collaborator'),
  });

  const updateCollaborator = useMutation({
    mutationFn: ({ id, data }) => db.entities.ProjectCollaborator.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myProjectCollaborators', user.email] });
    },
  });

  const handleInvite = () => {
    if (!inviteEmail.trim() || !showInvite) return;
    const existing = myCollaborators.find(c => c.project_id === showInvite.id && c.collaborator_email === inviteEmail.trim() && c.status !== 'removed');
    if (existing) {
      toast.error('This person has already been invited.');
      return;
    }
    inviteCollaborator.mutate({ project: showInvite, email: inviteEmail.trim(), role: inviteRole });
  };

  const acceptInvite = async (collab) => {
    await updateCollaborator.mutateAsync({ id: collab.id, data: { status: 'active' } });
    // Add collaborator email to the Project so they can read it
    try {
      const projects = await db.entities.Project.filter({ id: collab.project_id });
      if (projects[0]) {
        const proj = projects[0];
        const emails = [...new Set([...(proj.collaborator_emails || []), user.email])];
        await db.entities.Project.update(proj.id, { collaborator_emails: emails });
      }
    } catch {}
    queryClient.invalidateQueries({ queryKey: ['myProjectCollaborators', user.email] });
    toast.success(`You're now collaborating on "${collab.project_title}"!`);
  };

  return (
    <div>
      <div className="mb-5">
        <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
          <Users className="w-5 h-5 text-sanctum-green" /> Project Collaboration
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">Invite writers to co-author your projects. Collaborators can contribute drafts but cannot delete your project.</p>
      </div>

      {/* Pending Invitations */}
      {invitedProjects.filter(c => c.status === 'invited').length > 0 && (
        <div className="mb-5">
          <h3 className="text-sm font-semibold text-foreground mb-2">Pending Invitations</h3>
          <div className="space-y-2">
            {invitedProjects.filter(c => c.status === 'invited').map(c => (
              <Card key={c.id} className="bg-sanctum-gold/5 border-sanctum-gold/30 p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">{c.project_title}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    {c.role === 'editor' ? <Pencil className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    Invited as {c.role}
                  </p>
                </div>
                <Button size="sm" className="h-7 text-xs bg-sanctum-green/20 text-sanctum-green hover:bg-sanctum-green/30" onClick={() => acceptInvite(c)}>
                  Accept
                </Button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* My Projects with Collaborators */}
      <h3 className="text-sm font-semibold text-foreground mb-2">My Projects</h3>
      {myProjects.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <FolderOpen className="w-8 h-8 mx-auto mb-2 opacity-30" />
          <p className="text-xs">Create a project first, then invite collaborators.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {myProjects.map(p => {
            const collabs = myCollaborators.filter(c => c.project_id === p.id && c.status !== 'removed');
            const active = collabs.filter(c => c.status === 'active');
            const pending = collabs.filter(c => c.status === 'invited');
            return (
              <Card key={p.id} className="bg-card border-border p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">{p.title}</h4>
                    {p.genre && <Badge variant="secondary" className="text-[9px] h-4 mt-1">{p.genre}</Badge>}
                  </div>
                  <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => { setShowInvite(p); setInviteEmail(''); setInviteRole('editor'); }}>
                    <Mail className="w-3 h-3 mr-1" /> Invite
                  </Button>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                  <Users className="w-3 h-3" />
                  <span>{active.length} active collaborator{active.length !== 1 ? 's' : ''}</span>
                  {pending.length > 0 && <span className="text-sanctum-gold">· {pending.length} pending</span>}
                </div>
                {collabs.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {collabs.map(c => (
                      <div key={c.id} className="flex items-center gap-1 bg-muted rounded-full pl-2 pr-1 py-0.5">
                        {c.status === 'active' ? (
                          <Check className="w-2.5 h-2.5 text-sanctum-green" />
                        ) : (
                          <Clock className="w-2.5 h-2.5 text-sanctum-gold" />
                        )}
                        <span className="text-[10px] text-foreground">{c.collaborator_name}</span>
                        {c.status === 'active' ? (
                          <button
                            className="text-[8px] h-3 px-1 rounded-full bg-muted-foreground/10 hover:bg-sanctum-purple/20 flex items-center gap-0.5 transition-colors"
                            title={`Change role (currently ${c.role})`}
                            onClick={async () => {
                              const newRole = c.role === 'editor' ? 'viewer' : 'editor';
                              await updateCollaborator.mutateAsync({ id: c.id, data: { role: newRole } });
                              toast.success(`Role changed to ${newRole}`);
                            }}
                          >
                            {c.role === 'editor' ? <Pencil className="w-2 h-2" /> : <Eye className="w-2 h-2" />}
                          </button>
                        ) : (
                          <Badge variant="secondary" className="text-[8px] h-3 px-1">
                            {c.role === 'editor' ? <Pencil className="w-2 h-2" /> : <Eye className="w-2 h-2" />}
                          </Badge>
                        )}
                        <button
                          className="text-[9px] text-muted-foreground hover:text-destructive px-1"
                          title={c.status === 'active' ? 'Remove collaborator' : 'Cancel invite'}
                          onClick={async () => {
                            await updateCollaborator.mutateAsync({ id: c.id, data: { status: 'removed', role: 'viewer' } });
                            if (c.status === 'active') {
                              try {
                                const projects = await db.entities.Project.filter({ id: c.project_id });
                                if (projects[0]) {
                                  const proj = projects[0];
                                  const emails = (proj.collaborator_emails || []).filter(e => e !== c.collaborator_email);
                                  await db.entities.Project.update(proj.id, { collaborator_emails: emails });
                                }
                              } catch {}
                            }
                            queryClient.invalidateQueries({ queryKey: ['myProjectCollaborators', user.email] });
                            toast.success(c.status === 'active' ? 'Collaborator removed' : 'Invite cancelled');
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] text-muted-foreground italic">No collaborators yet. Invite a writer to co-author.</p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Projects I'm collaborating on */}
      {invitedProjects.filter(c => c.status === 'active').length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-foreground mb-2">Collaborating On</h3>
          <div className="space-y-2">
            {invitedProjects.filter(c => c.status === 'active').map(c => (
              <Card key={c.id} className="bg-card border-border p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">{c.project_title}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <Shield className="w-3 h-3" /> You're a {c.role}
                  </p>
                </div>
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => navigate('/Desk', { state: { openProjectId: c.project_id } })}>
                  Open Desk
                </Button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Invite Dialog */}
      <Dialog open={!!showInvite} onOpenChange={() => setShowInvite(null)}>
        <DialogContent className="bg-card border-border text-foreground">
          <DialogHeader>
            <DialogTitle>Invite Collaborator to "{showInvite?.title}"</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Writer's Email</Label>
              <Input value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} className="bg-muted border-border" placeholder="writer@example.com" type="email" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase">Role</Label>
              <div className="flex gap-2 mt-1">
                <button onClick={() => setInviteRole('editor')} className={`flex-1 p-2 rounded-lg border text-xs ${inviteRole === 'editor' ? 'border-sanctum-green bg-sanctum-green/10 text-sanctum-green' : 'border-border text-muted-foreground'}`}>
                  <Pencil className="w-3 h-3 mx-auto mb-1" /> Editor
                  <p className="text-[9px] mt-0.5">Can add drafts</p>
                </button>
                <button onClick={() => setInviteRole('viewer')} className={`flex-1 p-2 rounded-lg border text-xs ${inviteRole === 'viewer' ? 'border-sanctum-blue bg-sanctum-blue/10 text-sanctum-blue' : 'border-border text-muted-foreground'}`}>
                  <Eye className="w-3 h-3 mx-auto mb-1" /> Viewer
                  <p className="text-[9px] mt-0.5">Read-only access</p>
                </button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowInvite(null)}>Cancel</Button>
            <Button onClick={handleInvite} disabled={!inviteEmail.trim() || inviteCollaborator.isPending} className="bg-sanctum-green hover:bg-sanctum-green/90 text-white">
              {inviteCollaborator.isPending ? 'Sending...' : 'Send Invite'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}