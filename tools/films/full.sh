# full.sh film : wide and phone frames, retried until complete
f=$1; spp=$2
for k in 1 2 3; do python acc.py $f out_${f}_w 1600 900 $spp frames:150 && break; done
for k in 1 2 3; do python acc.py $f out_${f}_t 720 1280 $spp frames:150 && break; done
