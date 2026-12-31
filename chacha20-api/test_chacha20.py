"""
Test suite for the ChaCha20 implementation.

Uses RFC 8439 test vectors to verify correctness.
"""

import os
import random

import pytest

from chacha20 import (
    quarter_round as qr,
    chacha20_block,
    chacha20_crypt,
    init_state,
    generate_key,
    generate_nonce,
    SIGMA,
    MAX_COUNTER,
    avalanche_trace,
    StepLogger,
    _add32,
    _rotl32,
    _record_add,
    _record_xor,
    _record_rot,
)


def test_quarter_round():
    """Test quarter round against RFC 8439 Section 2.1.1 test vector."""
    state = [0x11111111, 0x01020304, 0x9b8d6f43, 0x01234567]
    qr(state, 0, 1, 2, 3)
    assert state[0] == 0xea2a92f4, f"a: expected 0xea2a92f4, got 0x{state[0]:08x}"
    assert state[1] == 0xcb1cf8ce, f"b: expected 0xcb1cf8ce, got 0x{state[1]:08x}"
    assert state[2] == 0x4581472e, f"c: expected 0x4581472e, got 0x{state[2]:08x}"
    assert state[3] == 0x5881c4bb, f"d: expected 0x5881c4bb, got 0x{state[3]:08x}"
    print("✅ Quarter round test passed (RFC 8439 §2.1.1)")


def test_chacha20_block_rfc2_3_2():
    """Test full block against RFC 8439 Section 2.3.2 test vector.

    Key   = 00:01:02:...:1f
    Nonce = 00:00:00:09:00:00:00:4a:00:00:00:00
    Counter = 1
    """
    key = bytes(range(32))
    nonce = bytes([
        0x00, 0x00, 0x00, 0x09,
        0x00, 0x00, 0x00, 0x4a,
        0x00, 0x00, 0x00, 0x00,
    ])
    counter = 1

    keystream, _ = chacha20_block(key, counter, nonce)

    # RFC 8439 §2.3.2 — Serialized block output
    expected = bytes([
        0x10, 0xf1, 0xe7, 0xe4, 0xd1, 0x3b, 0x59, 0x15,
        0x50, 0x0f, 0xdd, 0x1f, 0xa3, 0x20, 0x71, 0xc4,
        0xc7, 0xd1, 0xf4, 0xc7, 0x33, 0xc0, 0x68, 0x03,
        0x04, 0x22, 0xaa, 0x9a, 0xc3, 0xd4, 0x6c, 0x4e,
        0xd2, 0x82, 0x64, 0x46, 0x07, 0x9f, 0xaa, 0x09,
        0x14, 0xc2, 0xd7, 0x05, 0xd9, 0x8b, 0x02, 0xa2,
        0xb5, 0x12, 0x9c, 0xd1, 0xde, 0x16, 0x4e, 0xb9,
        0xcb, 0xd0, 0x83, 0xe8, 0xa2, 0x50, 0x3c, 0x4e,
    ])

    assert keystream == expected, (
        f"Block output mismatch!\n"
        f"  Got:      {keystream.hex()}\n"
        f"  Expected: {expected.hex()}"
    )
    print("✅ ChaCha20 block test passed (RFC 8439 §2.3.2)")


def test_encrypt_decrypt_roundtrip():
    """Test that encrypt → decrypt returns the original plaintext."""
    key = generate_key()
    nonce = generate_nonce()
    plaintext = "Hello, ChaCha20! Ini adalah test enkripsi stream cipher. 🔐"
    plaintext_bytes = plaintext.encode("utf-8")

    ciphertext, _ = chacha20_crypt(key, nonce, plaintext_bytes)
    decrypted, _ = chacha20_crypt(key, nonce, ciphertext)

    assert decrypted == plaintext_bytes, (
        f"Roundtrip failed!\n"
        f"  Original:  {plaintext_bytes.hex()}\n"
        f"  Decrypted: {decrypted.hex()}"
    )
    print("✅ Encrypt/decrypt roundtrip test passed")


def test_encrypt_decrypt_multiblock():
    """Test encryption/decryption with data spanning multiple 64-byte blocks."""
    key = generate_key()
    nonce = generate_nonce()
    plaintext = ("A" * 200).encode("utf-8")  # >3 blocks (200 bytes)

    ciphertext, _ = chacha20_crypt(key, nonce, plaintext)
    assert len(ciphertext) == 200

    decrypted, _ = chacha20_crypt(key, nonce, ciphertext)
    assert decrypted == plaintext
    print("✅ Multi-block encrypt/decrypt test passed")


def test_different_keys_produce_different_output():
    """Different keys must produce different ciphertexts."""
    key1 = generate_key()
    key2 = generate_key()
    nonce = generate_nonce()
    plaintext = b"same plaintext"

    ct1, _ = chacha20_crypt(key1, nonce, plaintext)
    ct2, _ = chacha20_crypt(key2, nonce, plaintext)
    assert ct1 != ct2
    print("✅ Different keys produce different output")


def test_step_logger():
    """Test that step logger records all 20 rounds."""
    key = bytes(range(32))
    nonce = bytes(12)
    _, logs = chacha20_block(key, 0, nonce, enable_logging=True)

    assert logs is not None
    # Should have: 1 initial + 80 QR details + 20 round summaries + 1 final = 102
    # Let's just check we have enough entries and the structure
    initial_logs = [l for l in logs if l["round"] == 0]
    final_logs = [l for l in logs if l["round"] == "final"]
    round_summaries = [
        l for l in logs
        if isinstance(l["round"], int) and l["round"] > 0
        and l.get("type") in ("column", "diagonal")
    ]

    assert len(initial_logs) == 1, f"Expected 1 initial log, got {len(initial_logs)}"
    assert len(final_logs) == 1, f"Expected 1 final log, got {len(final_logs)}"
    assert len(round_summaries) == 20, f"Expected 20 round summaries, got {len(round_summaries)}"
    print(f"✅ Step logger test passed ({len(logs)} total log entries)")


def test_init_state_layout():
    """Verify state matrix layout matches the spec."""
    key = bytes(range(32))
    nonce = bytes([0x00, 0x00, 0x00, 0x09, 0x00, 0x00, 0x00, 0x4a, 0x00, 0x00, 0x00, 0x00])
    counter = 1

    state = init_state(key, counter, nonce)

    # Check constants
    assert state[0:4] == SIGMA
    # Check counter
    assert state[12] == 1
    print("✅ State layout test passed")


def test_chacha20_encrypt_rfc2_4_2():
    """Test full encryption against RFC 8439 Section 2.4.2 test vector."""
    key = bytes(range(32))
    nonce = bytes.fromhex("000000000000004a00000000")
    plaintext = (
        b"Ladies and Gentlemen of the class of '99: If I could offer you "
        b"only one tip for the future, sunscreen would be it."
    )
    expected = bytes.fromhex(
        "6e2e359a2568f98041ba0728dd0d6981e97e7aec1d4360c20a27afccfd9fae0b"
        "f91b65c5524733ab8f593dabcd62b3571639d624e65152ab8f530c359f0861d8"
        "07ca0dbf500d6a6156a38e088a22b65e52bc514d16ccf806818ce91ab7793736"
        "5af90bbf74a35be6b40b8eedf2785e42874d"
    )

    ciphertext, _ = chacha20_crypt(key, nonce, plaintext, counter=1)
    assert ciphertext == expected, f"Got {ciphertext.hex()}"

    decrypted, _ = chacha20_crypt(key, nonce, ciphertext, counter=1)
    assert decrypted == plaintext
    print("✅ ChaCha20 encryption test passed (RFC 8439 §2.4.2)")


def test_chacha20_block_rfc_appendix_a1():
    """Test block function against RFC 8439 Appendix A.1 test vectors #1 and #2."""
    key = bytes(32)
    nonce = bytes(12)

    keystream0, _ = chacha20_block(key, 0, nonce)
    assert keystream0 == bytes.fromhex(
        "76b8e0ada0f13d90405d6ae55386bd28bdd219b8a08ded1aa836efcc8b770dc7"
        "da41597c5157488d7724e03fb8d84a376a43b8f41518a11cc387b669b2ee6586"
    ), f"Vector #1: got {keystream0.hex()}"

    keystream1, _ = chacha20_block(key, 1, nonce)
    assert keystream1 == bytes.fromhex(
        "9f07e7be5551387a98ba977c732d080dcb0f29a048e3656912c6533e32ee7aed"
        "29b721769ce64e43d57133b074d839d531ed1f28510afb45ace10a1f4b794d6f"
    ), f"Vector #2: got {keystream1.hex()}"
    print("✅ ChaCha20 block test passed (RFC 8439 Appendix A.1 #1, #2)")


def test_counter_out_of_range_rejected():
    """Counter must be a 32-bit unsigned value."""
    key, nonce = bytes(32), bytes(12)
    with pytest.raises(ValueError):
        init_state(key, -1, nonce)
    with pytest.raises(ValueError):
        init_state(key, MAX_COUNTER + 1, nonce)
    print("✅ Out-of-range counter rejected")


def test_counter_overflow_rejected():
    """Data needing blocks beyond counter 2^32-1 must not wrap around (RFC 8439 §2.4)."""
    key, nonce = bytes(32), bytes(12)

    # Exactly one block at the last counter value is allowed
    ciphertext, _ = chacha20_crypt(key, nonce, b"A" * 64, counter=MAX_COUNTER)
    assert len(ciphertext) == 64

    # A second block would wrap the counter to 0 → keystream reuse
    with pytest.raises(ValueError):
        chacha20_crypt(key, nonce, b"A" * 65, counter=MAX_COUNTER)
    print("✅ Counter overflow rejected")


def test_avalanche_effect_key_bit_flip():
    """Flipping one key bit should change ~50% of the 512 keystream bits."""
    rng = random.Random(8439)
    ratios = []
    for _ in range(100):
        key = bytearray(rng.randbytes(32))
        nonce = rng.randbytes(12)
        ks_a, _ = chacha20_block(bytes(key), 1, nonce)

        bit = rng.randrange(256)
        key[bit // 8] ^= 1 << (bit % 8)
        ks_b, _ = chacha20_block(bytes(key), 1, nonce)

        changed = sum(bin(x ^ y).count("1") for x, y in zip(ks_a, ks_b))
        ratios.append(changed / 512)

    mean = sum(ratios) / len(ratios)
    assert 0.45 < mean < 0.55, f"Avalanche mean {mean:.2%} far from 50%"
    print(f"✅ Avalanche effect test passed (mean {mean:.2%} bits changed)")


def test_avalanche_trace_structure():
    """Avalanche trace: 82 snapshots, starts at exactly 1 differing bit."""
    trace = avalanche_trace(bytes(range(32)), bytes(12), 1, "key", 0)
    steps = trace["steps"]

    assert len(steps) == 82  # initial + 80 quarter rounds + final
    assert steps[0]["total_diff_bits"] == 1
    assert steps[0]["diff_bits"][4] == 1  # key bit 0 lives in state word 4
    assert all(0 <= d <= 32 for s in steps for d in s["diff_bits"])
    assert trace["key_a_hex"] != trace["key_b_hex"]
    assert 0.40 < trace["keystream_diff_bits"] / 512 < 0.60

    # Final step must equal the XOR distance of the real keystream blocks
    ks_a, _ = chacha20_block(bytes(range(32)), 1, bytes(12))
    ks_b, _ = chacha20_block(bytes.fromhex(trace["key_b_hex"]), 1, bytes(12))
    assert trace["keystream_diff_bits"] == sum(bin(x ^ y).count("1") for x, y in zip(ks_a, ks_b))
    print("✅ Avalanche trace structure test passed")


def test_avalanche_trace_targets():
    """Each target flips the expected state word; invalid input is rejected."""
    key, nonce = bytes(32), bytes(12)
    assert avalanche_trace(key, nonce, 1, "counter", 31)["steps"][0]["diff_bits"][12] == 1
    assert avalanche_trace(key, nonce, 1, "nonce", 95)["steps"][0]["diff_bits"][15] == 1

    with pytest.raises(ValueError):
        avalanche_trace(key, nonce, 1, "nonce", 96)
    with pytest.raises(ValueError):
        avalanche_trace(key, nonce, 1, "plaintext", 0)
    print("✅ Avalanche trace targets test passed")


# ─────────────────────────────────────────────
#  Visualization log correctness (values shown in the UI)
# ─────────────────────────────────────────────

def _matrix(rows: str) -> list[list[str]]:
    """Parse an RFC-style 4x4 hex block into the logger's state_matrix format."""
    words = rows.replace("*", "").split()
    return [[f"0x{int(w, 16):08x}" for w in words[r * 4:r * 4 + 4]] for r in range(4)]


def test_visualized_arx_operations_rfc_2_1():
    """ARX micro-step records show the RFC 8439 §2.1 worked example values."""
    c = _add32(0x77777777, 0x01234567)
    add = _record_add("c", "d", 2, 3, 0x77777777, 0x01234567, c)
    assert add["result_hex"] == "0x789abcde"

    b = 0x01020304 ^ c
    xor = _record_xor("b", "c", 1, 2, 0x01020304, c, b)
    assert xor["result_hex"] == "0x7998bfda"

    rot = _record_rot("b", 1, b, _rotl32(b, 7), 7)
    assert rot["result_hex"] == "0xcc5fed3c"
    assert rot["result_bin"] == f"{0xcc5fed3c:032b}"
    print("✅ Visualized ARX operations match RFC 8439 §2.1")


def test_visualized_quarter_round_on_state_rfc_2_2_1():
    """The logged quarter round on a full state matches RFC 8439 §2.2.1,
    and replaying its 12 micro-steps reproduces the logged result."""
    before = """
        879531e0  c5ecf37d  516461b1  c9a62f8a
        44c20ef3  3390af7f  d9fc690b  2a5f714c
        53372767  b00a5631  974c541a  359e9963
        5c971061  3d631689  2098d9d6  91dbd320"""
    after = """
        879531e0  c5ecf37d *bdb886dc  c9a62f8a
        44c20ef3  3390af7f  d9fc690b *cfacafd2
       *e46bea80  b00a5631  974c541a  359e9963
        5c971061 *ccc07c79  2098d9d6  91dbd320"""
    state = [int(w, 16) for w in before.split()]
    logger = StepLogger()
    qr(state, 2, 7, 8, 13, logger, round_num=2, qr_label="QR(2, 7, 8, 13)")

    entry = logger.to_list()[0]
    assert entry["state_matrix"] == _matrix(after)
    assert entry["affected_words"] == {
        "state[2]": "0xbdb886dc", "state[7]": "0xcfacafd2",
        "state[8]": "0xe46bea80", "state[13]": "0xccc07c79",
    }

    steps = entry["arx_micro_steps"]
    assert [s["op"] for s in steps] == ["ADD", "XOR", "ROT"] * 4
    assert [s["shift"] for s in steps if s["op"] == "ROT"] == [16, 12, 8, 7]

    # Each step starts from the value the previous steps left behind
    replay = [int(w, 16) for w in before.split()]
    for step in steps:
        target = step["target_idx"]
        assert step["operand1_hex"] == f"0x{replay[target]:08x}"
        if "source_idx" in step:
            assert step["operand2_hex"] == f"0x{replay[step['source_idx']]:08x}"
        replay[target] = int(step["result_hex"], 16)
    assert replay == state
    print("✅ Visualized quarter round matches RFC 8439 §2.2.1")


def test_visualized_block_states_rfc_2_3_2():
    """Logged initial, after-20-rounds and final states match RFC 8439 §2.3.2."""
    key = bytes(range(32))
    nonce = bytes.fromhex("000000090000004a00000000")
    _, logs = chacha20_block(key, 1, nonce, enable_logging=True)

    initial = next(e for e in logs if e["round"] == 0)
    round20 = next(e for e in logs if e["round"] == 20 and e.get("type") == "diagonal")
    final = next(e for e in logs if e["round"] == "final")

    assert initial["state_matrix"] == _matrix("""
        61707865  3320646e  79622d32  6b206574
        03020100  07060504  0b0a0908  0f0e0d0c
        13121110  17161514  1b1a1918  1f1e1d1c
        00000001  09000000  4a000000  00000000""")
    assert round20["state_matrix"] == _matrix("""
        837778ab  e238d763  a67ae21e  5950bb2f
        c4f2d0c7  fc62bb2f  8fa018fc  3f5ec7b7
        335271c2  f29489f3  eabda8fc  82e46ebd
        d19c12b4  b04e16de  9e83d0cb  4e3c50a2""")
    assert final["state_matrix"] == _matrix("""
        e4e7f110  15593bd1  1fdd0f50  c47120a3
        c7f4d1c7  0368c033  9aaa2204  4e6cd4c3
        466482d2  09aa9f07  05d7c214  a2028bd9
        d19c12b5  b94e16de  e883d0cb  4e3c50a2""")
    print("✅ Visualized block states match RFC 8439 §2.3.2")


if __name__ == "__main__":
    import sys
    sys.stdout.reconfigure(encoding="utf-8")  # emoji output on Windows consoles

    print("=" * 50)
    print("  ChaCha20 Test Suite")
    print("=" * 50)
    print()

    test_quarter_round()
    test_chacha20_block_rfc2_3_2()
    test_chacha20_encrypt_rfc2_4_2()
    test_chacha20_block_rfc_appendix_a1()
    test_counter_out_of_range_rejected()
    test_counter_overflow_rejected()
    test_avalanche_effect_key_bit_flip()
    test_avalanche_trace_structure()
    test_avalanche_trace_targets()
    test_visualized_arx_operations_rfc_2_1()
    test_visualized_quarter_round_on_state_rfc_2_2_1()
    test_visualized_block_states_rfc_2_3_2()
    test_encrypt_decrypt_roundtrip()
    test_encrypt_decrypt_multiblock()
    test_different_keys_produce_different_output()
    test_step_logger()
    test_init_state_layout()

    print()
    print("=" * 50)
    print("  All tests passed! ✅")
    print("=" * 50)
