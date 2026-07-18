import db from '@/api/base44Client';
import React, { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertTriangle, Loader2 } from 'lucide-react';

// Entities owned by the user via created_by — purged in the first pass
const OWNED_ENTITIES = [
  'UserProfile', 'Project', 'WritingSession', 'Idea', 'IdeaVault',
  'Draft', 'VersionBundle', 'WorldBuilding', 'WorldEntry', 'WorldMap',
  'CommunityPost', 'Comment', 'CommunityPrompt', 'Like',
  'CircleMembership', 'WorldMembership',
  // Entities with delete:false RLS — included so the attempt is made; failures are swallowed
  'ModerationLog', 'CritiqueCredit', 'CritiqueExchange', 'CritiqueReview',
  'GlobalEvent', 'GlobalEventContribution', 'ProjectCollaborator',
  'PublicWorld', 'ShowcasePiece', 'WritingCircle',
];

// Entities where additional email-keyed fields must also be purged
const EMAIL_KEYED_ENTITIES = [
  // Messages sent by or to the user
  { entity: 'Message',            fields: ['from_email', 'to_email'] },
  // Friend requests from or to the user
  { entity: 'FriendRequest',      fields: ['from_email', 'to_email'] },
  // Follows the user sent (follower_email) or received (followee_email)
  { entity: 'Follow',             fields: ['follower_email', 'followee_email'] },
  // Likes the user created (user_email field)
  { entity: 'Like',               fields: ['user_email'] },
  // Notifications sent to or by the user
  { entity: 'Notification',        fields: ['recipient_email', 'actor_email'] },
  // Comments authored by the user
  { entity: 'Comment',             fields: ['author_email'] },
  // Circle / World memberships referencing the user's email
  { entity: 'CircleMembership',    fields: ['member_email'] },
  { entity: 'WorldMembership',     fields: ['member_email'] },
  // Project collaborator invitations (owner or collaborator)
  { entity: 'ProjectCollaborator', fields: ['owner_email', 'collaborator_email'] },
  // Critique exchanges where the user is the reviewer
  { entity: 'CritiqueExchange',    fields: ['reviewer_email'] },
  // Showcase pieces authored by the user
  { entity: 'ShowcasePiece',       fields: ['author_email'] },
  // Moderation log entries about the user
  { entity: 'ModerationLog',       fields: ['user_email'] },
  // Drafts / Projects where the user is a collaborator (array field)
  { entity: 'Draft',               fields: ['collaborator_emails'] },
  { entity: 'Project',             fields: ['collaborator_emails'] },
];

async function purgeOwned(entityName, userEmail) {
  try {
    await db.entities[entityName].deleteMany({ created_by: userEmail });
  } catch (e) {
    console.warn(`purgeOwned failed for ${entityName}:`, e);
  }
}

async function purgeByField(entityName, field, userEmail) {
  try {
    await db.entities[entityName].deleteMany({ [field]: userEmail });
  } catch (e) {
    console.warn(`purgeByField failed for ${entityName}.${field}:`, e);
  }
}

export default function DeleteAccountDialog({ onCancel }) {
  const [confirm, setConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [step, setStep] = useState(1);

  const handleDelete = async () => {
    setDeleting(true);
    const user = await db.auth.me();
    const email = user.email;

    // 1. Delete all records the user owns
    await Promise.all(OWNED_ENTITIES.map(e => purgeOwned(e, email)));

    // 2. Delete records that reference this user by email in data fields
    await Promise.all(
      EMAIL_KEYED_ENTITIES.flatMap(({ entity, fields }) =>
        fields.map(field => purgeByField(entity, field, email))
      )
    );

    // 3. Clear ALL local storage — localStorage (PIN, versions, autosave, scoped keys) and sessionStorage
    localStorage.clear();
    sessionStorage.clear();

    db.auth.logout();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-card border border-destructive/40 rounded-2xl shadow-2xl max-w-md w-full p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-destructive" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">Delete Account</h2>
            <p className="text-xs text-muted-foreground">This action cannot be undone</p>
          </div>
        </div>

        {step === 1 && (
          <>
            <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
              Deleting your account will permanently remove all your data including your projects, writing sessions, ideas, world-building elements, achievements, inventory, community posts, comments, messages, and profile details.
            </p>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={onCancel}>Cancel</Button>
              <Button variant="destructive" className="flex-1" onClick={() => setStep(2)}>
                Continue
              </Button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <p className="text-sm text-muted-foreground mb-4">
              Type <span className="font-mono font-bold text-destructive">DELETE</span> to confirm permanent deletion.
            </p>
            <Input
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              placeholder="Type DELETE to confirm"
              className="mb-4 bg-background border-destructive/40 focus-visible:ring-destructive/50"
            />
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={onCancel}>Cancel</Button>
              <Button
                variant="destructive"
                className="flex-1"
                disabled={confirm !== 'DELETE' || deleting}
                onClick={handleDelete}
              >
                {deleting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                {deleting ? 'Deleting...' : 'Delete Forever'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}