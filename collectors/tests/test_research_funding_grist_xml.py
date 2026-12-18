from research_funding import _grist_rows, _parse_grist_payload


class Response:
    status_code = 200

    def __init__(self, body, content_type="text/xml"):
        self.content = body.encode("utf-8")
        self.text = body
        self.headers = {"Content-Type": content_type}


def test_grist_xml_response_is_converted_to_grant_rows():
    response = Response(
        """<?xml version="1.0"?>
        <GristResults>
          <Grants>
            <Grant>
              <Id>GRANT-123</Id>
              <Title>CAR-T cell therapy translational research</Title>
              <Abstract>Development of engineered CAR T cells for leukemia.</Abstract>
              <Funder>Example Research Council</Funder>
            </Grant>
            <Grant>
              <Id>GRANT-456</Id>
              <Title>MSC manufacturing research</Title>
              <Abstract>Mesenchymal stromal cell processing and potency.</Abstract>
            </Grant>
          </Grants>
        </GristResults>"""
    )
    payload = _parse_grist_payload(response)
    rows = _grist_rows(payload)
    assert len(rows) == 2
    assert rows[0]["Id"] == "GRANT-123"
    assert rows[0]["Title"] == "CAR-T cell therapy translational research"
    assert rows[1]["Id"] == "GRANT-456"


def test_namespaced_grist_xml_is_supported():
    response = Response(
        """<g:GristResults xmlns:g="https://example.org/grist">
          <g:Grant><g:Id>G-1</g:Id><g:Title>Gene therapy vector development</g:Title></g:Grant>
        </g:GristResults>"""
    )
    rows = _grist_rows(_parse_grist_payload(response))
    assert rows == [{"Id": "G-1", "Title": "Gene therapy vector development"}]


def test_grist_json_response_remains_supported():
    class JsonResponse(Response):
        def __init__(self):
            super().__init__('{"results":[{"Id":"G-2","Title":"Stem cell therapy"}]}', "application/json")

        def json(self):
            return {"results": [{"Id": "G-2", "Title": "Stem cell therapy"}]}

    rows = _grist_rows(_parse_grist_payload(JsonResponse()))
    assert rows == [{"Id": "G-2", "Title": "Stem cell therapy"}]


def test_malformed_grist_xml_fails_without_exposing_response_body():
    response = Response("<GristResults><secret-token>do-not-log</GristResults>")
    try:
        _parse_grist_payload(response)
    except ValueError as exc:
        assert str(exc) == "Europe PMC GRIST returned malformed XML"
        assert "do-not-log" not in str(exc)
    else:
        raise AssertionError("Expected malformed XML to be rejected")
