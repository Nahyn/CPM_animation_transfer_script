const data_types = {};
data_types.ANIMATION = "animation";
data_types.MODEL = "model";
data_types.RESULT = "result";

const data_textarea = {};
const data_file_inputs = {};

function get_file (_input) {
	return new Response(_input.files[0]).json().then(json => {
		return json
	}, 
	err => {
		console.log("NOT JSON")
	})
}

function on_file_added() {
	[data_types.ANIMATION, data_types.MODEL].forEach( _data_type => {
		let current_input = data_file_inputs[_data_type];
		
		if(current_input.files.length > 0) [
			get_file(current_input).then(
				_data => {
					data_textarea[_data_type].value = JSON.stringify(_data);
				},
				() => {}
			)
			.finally(() => {
				current_input.value = [];
			})
		]
	});

	on_json_changed();
}

function parse_node_children( _node, _callback ) {
	_callback(_node)

	if(_node != null && _node.children != null) {
		_node.children.forEach( _child => {
			parse_node_children(_child, _callback);
		} )
	}
}


// On a textarea change
// - Grab the IDs to use from the ANIMATION json
// - Apply the IDs to the MODEL json on the parts with unique name
// - Update the RESULT with the data
function on_json_changed() {
	let animation_data = data_textarea[data_types.ANIMATION].value
	let model_animation = data_textarea[data_types.MODEL].value 

	if(animation_data == "" || model_animation == "") {
		clear_result()
		return
	}

	animation_data = JSON.parse(animation_data)
	model_data = JSON.parse(model_animation)

	const doubled_ids = [];
	const animation_part_ids = {}
	
	// Collection of the IDs used in the animations
	animation_data.elements.forEach(_skeleton_limb_root => {
		parse_node_children(_skeleton_limb_root, (_node) => {
			let node_name = _node.name;
			let node_storeID = _node.storeID;

			if(!node_name || !node_storeID) {
				return;
			}

			if(animation_part_ids[node_name] || doubled_ids.indexOf(node_name) > -1) {
				delete animation_part_ids[node_name];

				if(doubled_ids.indexOf(node_name) > -1) {
					doubled_ids.push_back(node_name);
				}
				
				return;
			}

			animation_part_ids[node_name] = node_storeID;
		});
	});
	
	// Applying the ANIMATION IDs to the model 
	model_data.elements.forEach(_skeleton_limb_root => {
		parse_node_children(_skeleton_limb_root, (_node) => {
			let node_name = _node.name;

			if(!node_name) {
				return;
			}

			if(!animation_part_ids[node_name]) {
				return;
			}

			_node.storeID = animation_part_ids[node_name];
		});
	});

	data_textarea[data_types.RESULT].value = JSON.stringify(model_data);
}

function clear_result() {
	data_textarea[data_types.RESULT].value = "";
}

window.onload = (_event) => {
	data_textarea[data_types.ANIMATION] = document.getElementById("animation_textarea");
	data_textarea[data_types.MODEL] = document.getElementById("model_textarea");
	data_textarea[data_types.RESULT] = document.getElementById("result_textarea");

	data_textarea[data_types.ANIMATION].onblur = on_json_changed
	data_textarea[data_types.MODEL].onblur = on_json_changed
	
	data_textarea[data_types.ANIMATION].onfocus = clear_result
	data_textarea[data_types.MODEL].onfocus = clear_result
	data_textarea[data_types.ANIMATION].onkeyup = clear_result
	data_textarea[data_types.MODEL].onkeyup = clear_result
	

	data_file_inputs[data_types.ANIMATION] = document.getElementById("animation_file_input");
	data_file_inputs[data_types.MODEL] = document.getElementById("model_file_input");
	
	data_file_inputs[data_types.ANIMATION].onchange = on_file_added
	data_file_inputs[data_types.MODEL].onchange = on_file_added
}