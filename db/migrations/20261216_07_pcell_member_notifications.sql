-- PCELL member notification center v1.
-- Additive, member-private notifications. No production migration is applied by this PR.
CREATE TABLE IF NOT EXISTS pcell_member_notifications (
  id BIGSERIAL PRIMARY KEY,
  recipient_user_id TEXT NOT NULL,
  notification_type TEXT NOT NULL CHECK (notification_type IN ('collaboration_application','collaboration_decision','system')),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 180),
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  target_path TEXT NOT NULL CHECK (target_path LIKE '/%'),
  related_entity_type TEXT,
  related_entity_id BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS pcell_member_notifications_inbox_idx
  ON pcell_member_notifications(recipient_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS pcell_member_notifications_unread_idx
  ON pcell_member_notifications(recipient_user_id, created_at DESC)
  WHERE read_at IS NULL;

CREATE OR REPLACE FUNCTION pcell_notify_collaboration_application()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE v_owner TEXT; v_title TEXT;
BEGIN
  SELECT owner_user_id, title INTO v_owner, v_title
  FROM pcell_collaboration_opportunities WHERE id = NEW.opportunity_id;
  IF v_owner IS NOT NULL AND v_owner <> NEW.applicant_user_id THEN
    INSERT INTO pcell_member_notifications
      (recipient_user_id, notification_type, title, body, target_path, related_entity_type, related_entity_id)
    VALUES
      (v_owner, 'collaboration_application', 'New collaboration application',
       'A researcher has applied to: ' || left(v_title, 700),
       '/en/connect/collaborations', 'collaboration_application', NEW.id);
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS pcell_collaboration_application_notification ON pcell_collaboration_applications;
CREATE TRIGGER pcell_collaboration_application_notification
AFTER INSERT ON pcell_collaboration_applications
FOR EACH ROW EXECUTE FUNCTION pcell_notify_collaboration_application();

CREATE OR REPLACE FUNCTION pcell_notify_collaboration_decision()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE v_title TEXT;
BEGIN
  IF OLD.status = 'pending' AND NEW.status IN ('accepted','declined') THEN
    SELECT title INTO v_title FROM pcell_collaboration_opportunities WHERE id = NEW.opportunity_id;
    INSERT INTO pcell_member_notifications
      (recipient_user_id, notification_type, title, body, target_path, related_entity_type, related_entity_id)
    VALUES
      (NEW.applicant_user_id, 'collaboration_decision', 'Your collaboration application was ' || NEW.status,
       'The owner reviewed your application for: ' || left(coalesce(v_title, 'a collaboration opportunity'), 700),
       '/en/connect/collaborations', 'collaboration_application', NEW.id);
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS pcell_collaboration_decision_notification ON pcell_collaboration_applications;
CREATE TRIGGER pcell_collaboration_decision_notification
AFTER UPDATE OF status ON pcell_collaboration_applications
FOR EACH ROW EXECUTE FUNCTION pcell_notify_collaboration_decision();
