-- Keep multi-table court writes atomic so retries are not blocked by partial rows.

CREATE OR REPLACE FUNCTION create_court_case_with_charges(
  p_case_number TEXT,
  p_character_name TEXT,
  p_discord_id TEXT,
  p_arrested_at TIMESTAMPTZ,
  p_arresting_officer TEXT,
  p_agency TEXT,
  p_location TEXT,
  p_narrative TEXT,
  p_created_by BIGINT,
  p_charges JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_case court_cases%ROWTYPE;
  v_charges JSONB;
BEGIN
  IF p_charges IS NULL OR jsonb_typeof(p_charges) <> 'array' OR jsonb_array_length(p_charges) = 0 THEN
    RAISE EXCEPTION 'At least one charge is required.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO court_cases (
    case_number,
    character_name,
    discord_id,
    arrested_at,
    arresting_officer,
    agency,
    location,
    narrative,
    created_by
  )
  VALUES (
    p_case_number,
    p_character_name,
    p_discord_id,
    p_arrested_at,
    p_arresting_officer,
    p_agency,
    p_location,
    p_narrative,
    p_created_by
  )
  RETURNING * INTO v_case;

  WITH inserted_charges AS (
    INSERT INTO court_charges (
      case_id,
      charge_name,
      charge_code,
      severity
    )
    SELECT
      v_case.id,
      charge.charge_name,
      charge.charge_code,
      COALESCE(charge.severity, 'misdemeanor')
    FROM jsonb_to_recordset(p_charges) AS charge(
      charge_name TEXT,
      charge_code TEXT,
      severity TEXT
    )
    RETURNING *
  )
  SELECT COALESCE(jsonb_agg(to_jsonb(inserted_charges) ORDER BY inserted_charges.id), '[]'::JSONB)
  INTO v_charges
  FROM inserted_charges;

  RETURN jsonb_build_object(
    'case', to_jsonb(v_case),
    'charges', v_charges
  );
END;
$$;

CREATE OR REPLACE FUNCTION file_court_appeal_atomic(
  p_case_id BIGINT,
  p_filed_by BIGINT,
  p_filed_by_discord_id TEXT,
  p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_case court_cases%ROWTYPE;
  v_appeal court_appeals%ROWTYPE;
BEGIN
  SELECT *
  INTO v_case
  FROM court_cases
  WHERE id = p_case_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Case not found.' USING ERRCODE = 'P0002';
  END IF;
  IF v_case.discord_id IS DISTINCT FROM p_filed_by_discord_id THEN
    RAISE EXCEPTION 'You can only appeal your own court records.' USING ERRCODE = '42501';
  END IF;
  IF v_case.visibility <> 'public' OR v_case.status = 'sealed' THEN
    RAISE EXCEPTION 'This case cannot be appealed.' USING ERRCODE = '42501';
  END IF;
  IF v_case.status IN ('expunged', 'appeal_granted') THEN
    RAISE EXCEPTION 'This case has already been expunged.' USING ERRCODE = '42501';
  END IF;
  IF v_case.status = 'appeal_pending' THEN
    RAISE EXCEPTION 'An appeal is already pending for this case.' USING ERRCODE = '23505';
  END IF;
  IF NOW() - v_case.arrested_at < INTERVAL '30 days' THEN
    RAISE EXCEPTION 'Appeals are only available 30 days after the arrest date.' USING ERRCODE = '42501';
  END IF;

  INSERT INTO court_appeals (case_id, filed_by, reason)
  VALUES (p_case_id, p_filed_by, p_reason)
  RETURNING * INTO v_appeal;

  UPDATE court_cases
  SET status = 'appeal_pending', updated_at = NOW()
  WHERE id = p_case_id;

  RETURN to_jsonb(v_appeal);
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'An appeal is already pending for this case.' USING ERRCODE = '23505';
END;
$$;

CREATE OR REPLACE FUNCTION decide_court_appeal_atomic(
  p_appeal_id BIGINT,
  p_decision TEXT,
  p_reviewer_id BIGINT,
  p_reviewer_notes TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_appeal court_appeals%ROWTYPE;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  IF p_decision NOT IN ('granted', 'denied') THEN
    RAISE EXCEPTION 'Invalid appeal decision.' USING ERRCODE = '22023';
  END IF;

  SELECT *
  INTO v_appeal
  FROM court_appeals
  WHERE id = p_appeal_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Appeal not found.' USING ERRCODE = 'P0002';
  END IF;
  IF v_appeal.status <> 'pending' THEN
    RAISE EXCEPTION 'This appeal has already been reviewed.' USING ERRCODE = '42501';
  END IF;

  PERFORM 1
  FROM court_cases
  WHERE id = v_appeal.case_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Case not found.' USING ERRCODE = 'P0002';
  END IF;

  IF p_decision = 'granted' THEN
    UPDATE court_charges
    SET
      status = 'expunged',
      expunged_at = v_now,
      expunged_by = p_reviewer_id
    WHERE case_id = v_appeal.case_id
      AND status = 'active';

    UPDATE court_cases
    SET
      status = 'expunged',
      visibility = 'sealed',
      updated_at = v_now
    WHERE id = v_appeal.case_id;
  ELSE
    UPDATE court_cases
    SET status = 'active', updated_at = v_now
    WHERE id = v_appeal.case_id;
  END IF;

  UPDATE court_appeals
  SET
    status = p_decision,
    reviewed_by = p_reviewer_id,
    reviewed_at = v_now,
    reviewer_notes = NULLIF(BTRIM(p_reviewer_notes), '')
  WHERE id = p_appeal_id
  RETURNING * INTO v_appeal;

  RETURN to_jsonb(v_appeal);
END;
$$;

REVOKE ALL ON FUNCTION create_court_case_with_charges(TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT, TEXT, TEXT, TEXT, BIGINT, JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION file_court_appeal_atomic(BIGINT, BIGINT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION decide_court_appeal_atomic(BIGINT, TEXT, BIGINT, TEXT) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION create_court_case_with_charges(TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT, TEXT, TEXT, TEXT, BIGINT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION file_court_appeal_atomic(BIGINT, BIGINT, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION decide_court_appeal_atomic(BIGINT, TEXT, BIGINT, TEXT) TO service_role;
