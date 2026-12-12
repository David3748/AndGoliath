"""Acting stage for goliath_performance.py: authored anticipation / overshoot clips per beat.
Runs after every other clip (falls, reach, face, expressions) exists, before paint and toon normals.
Owned by the acting pass; a no-op until it's written."""
import bpy


def build_acting():
    print('ACTING none')
