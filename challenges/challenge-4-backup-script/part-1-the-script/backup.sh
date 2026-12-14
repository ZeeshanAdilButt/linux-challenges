#!/usr/bin/env bash
# backup.sh: make a dated archive of a folder.
# Usage: ./backup.sh SOURCE DEST
#
# This is the script from chapter 7.1. It works when nothing goes wrong,
# and it says it worked when something does go wrong.
# Part 1 and part 2 of challenge 4 fix it. Read the README first.

src=$1
dest=$2
stamp=$(date +%Y%m%d-%H%M%S)
name=backup-$(basename $src)-$stamp.tar.gz

cd $dest
tar -cf - -C $(dirname $src) $(basename $src) | gzip > $name
echo "Backup complete"
